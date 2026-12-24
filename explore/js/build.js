/*
 * Explore: from a survey to a neighbourhood (see explore/ in README.md).
 *
 * A place's file (place.json) holds what was surveyed: each building's outline, how high its walls stand, how its roof
 * folds, and what it is built of. This file puts it up: walls, gables, roofs, parapets, chimneys, dormers, doors and
 * the archways you can walk through. It runs in a Web Worker (worker.js) and only makes numbers.
 *
 * Walls are plain rectangles. Their windows are placed and drawn by the walls' own material (surfaces.js, facade), which
 * is told how far along the wall and how far up it each point is. Everything else is made with the kit (kit.js).
 *
 * Maps run x east and y north, in metres. The world runs x east, y up and z south, so z = -y.
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {};
  const K = G.ASKit, S = EX.surf, CELL = 120;
  Object.assign(K.SIZES, S.SIZES);
  EX.landmarks = EX.landmarks || {};

  const STONE = { gothic: 1, limegothic: 1, brickgothic: 1, firestone: 1, brownstone: 1, romanesque: 1, victorian: 1, chicago: 1 };
  const HOUSE = { house: 1, tudor: 1, colonial: 1 };
  const MODERN = { brickmodern: 1, limemodern: 1, concrete: 1, granite: 1, glass: 1, steel: 1, aggregate: 1, regenstein: 1, shaft: 1, fins: 1, palevsky: 1 };
  // the paints and bricks of ordinary streets
  const PAINT = [[1, 1, 0.98], [0.96, 0.94, 0.86], [0.78, 0.82, 0.84], [0.86, 0.83, 0.72], [0.70, 0.74, 0.70], [0.98, 0.97, 0.94], [0.62, 0.68, 0.74], [0.90, 0.86, 0.78], [0.80, 0.76, 0.70], [0.55, 0.58, 0.60]];
  const BRICKS = [[1, 1, 1], [0.94, 0.88, 0.84], [1.05, 0.96, 0.88], [0.86, 0.84, 0.84], [1.0, 0.9, 0.84]];
  const ROOFS = [[1, 1, 1], [0.86, 0.88, 0.94], [1.06, 0.98, 0.9], [0.8, 0.8, 0.8], [0.94, 1.0, 0.94]];

  /* ---------- walls: rectangles that know where on the wall they are ---------- */
  function Walls() { this.p = []; this.n = []; this.f = []; this.s = []; this.c = []; this.i = []; }
  Walls.prototype.poly = function (pts, n, fs, st, seed, tint) {
    const o = this.p.length / 3;
    for (let k = 0; k < pts.length; k++) {
      this.p.push(pts[k][0], pts[k][1], pts[k][2]); this.n.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127), 0);
      this.f.push(fs[k][0], fs[k][1], fs[k][2], fs[k][3]); this.s.push(st, Math.floor(seed * 1023) / 1024);
      this.c.push(Math.min(255, tint[0] * 200), Math.min(255, tint[1] * 200), Math.min(255, tint[2] * 200), 255);
    }
    for (let k = 2; k < pts.length; k++) this.i.push(o, o + k - 1, o + k);
  };
  Walls.prototype.done = function () {
    return { pos: new Float32Array(this.p), nrm: new Int8Array(this.n), f: new Float32Array(this.f), s: new Float32Array(this.s), col: new Uint8Array(this.c), idx: new Uint32Array(this.i) };
  };

  // the outline of an archway as heights over u = -1 .. 1; pt says how pointed it is
  const archY = (u, h, w, pt) => { const rise = w * (pt > 0 ? 0.42 : 0.5); return h - rise + rise * (1 - pt * Math.abs(u)) * Math.sqrt(Math.max(0, 1 - u * u)); };

  /* ---------- ironwork you can see through: faces whose bars the material works out (surfaces.js, lace) ---------- */
  function Lace() { this.p = []; this.n = []; this.u = []; this.l = []; this.c = []; this.i = []; }
  // corners a, b, c, d in the world, a at (u0, v0) and c at (u1, v1); kind and w: see F_LACE; tint: the paint
  Lace.prototype.face = function (a, b, c, d, u0, v0, u1, v1, kind, w, tint) {
    const o = this.p.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let x = e[1] * f[2] - e[2] * f[1], y = e[2] * f[0] - e[0] * f[2], z = e[0] * f[1] - e[1] * f[0]; const l = Math.hypot(x, y, z); if (l < 1e-7) return; x = Math.round(x / l * 127); y = Math.round(y / l * 127); z = Math.round(z / l * 127);
    [[a, u0, v0], [b, u1, v0], [c, u1, v1], [d, u0, v1]].forEach(q => { this.p.push(q[0][0], q[0][1], q[0][2]); this.n.push(x, y, z, 0); this.u.push(q[1], q[2]); this.l.push(kind); this.c.push(Math.min(255, tint[0] * 255), Math.min(255, tint[1] * 255), Math.min(255, tint[2] * 255), Math.round(w * 255)); });
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  Lace.prototype.done = function () { return this.i.length ? { pos: new Float32Array(this.p), nrm: new Int8Array(this.n), uv: new Float32Array(this.u), layer: new Uint8Array(this.l), col: new Uint8Array(this.c), idx: new Uint32Array(this.i) } : null; };

  EX.Town = function (place, ground, detail) {
    const W = place.world, nx = place.grid[0], ny = place.grid[1], gs = place.grid[2];
    const T = this; T.place = place; T.cells = {}; T.solidWalls = []; T.doors = []; T.detail = detail; T.passages = [];
    T.ground = (x, y) => {
      let i = (x - W[0]) / gs, j = (W[3] - y) / gs; i = Math.max(0, Math.min(nx - 1.001, i)); j = Math.max(0, Math.min(ny - 1.001, j));
      const a = i | 0, b = j | 0, u = i - a, v = j - b, o = b * nx + a;
      return (ground[o] * (1 - u) + ground[o + 1] * u) * (1 - v) + (ground[o + nx] * (1 - u) + ground[o + nx + 1] * u) * v;
    };
    T.cell = (x, y) => {
      const id = Math.floor((x - W[0]) / CELL) + '_' + Math.floor((y - W[2]) / CELL);
      return T.cells[id] || (T.cells[id] = { w: new Walls(), b: new K.Builder(detail), far: x < W[0] || x > W[1] || y < W[2] || y > W[3] });
    };
    // railings, nets and laced girders near (x, y); id: a set of its own
    T.lace = (x, y, id) => { const k = 'lace:' + (id || Math.floor((x - W[0]) / CELL / 2) + '_' + Math.floor((y - W[2]) / CELL / 2)); return (T.cells[k] || (T.cells[k] = { w: new Walls(), b: new K.Builder(detail), lace: new Lace(), far: x < W[0] || x > W[1] || y < W[2] || y > W[3] })).lace; };
    // a boat, say: something modelled round its own middle that place.js moves about (live)
    T.mover = id => (T.cells['move:' + id] = T.cells['move:' + id] || { w: new Walls(), b: new K.Builder(detail) });
    // sheets of glass you can see through, all in one
    T.clear = () => (T.cells.clear = T.cells.clear || { w: new Walls(), b: new K.Builder(detail), far: 1 }).b;
  };
  const TP = EX.Town.prototype;

  TP.building = function (B, no) {
    const T = this, P0 = B.p[0]; let cx = 0, cy = 0; P0.forEach(q => { cx += q[0] / P0.length; cy += q[1] / P0.length; });
    const c = T.cell(cx, cy), w = c.w, b = c.b, R = K.RNG(no * 7919 + 13), st = S.styleId(B.s), A = S.FA[B.s] || S.FA.brick, base = B.g, seed = R();
    const stone = STONE[B.s], house = HOUSE[B.s], modern = MODERN[B.s], isShop = B.s === 'shop';
    let tint = [1, 1, 1];
    if (B.s === 'house') tint = R.pick(PAINT); else if (A.wall === 'brick') tint = R.pick(BRICKS); else { const v = R.range(0.94, 1.05); tint = [v, v, v]; }
    if (B.tint) tint = B.tint;
    tint = tint.map(v => v * 1.0);
    const roofTint = R.pick(ROOFS), rl = B.roof || A.roof, trimKey = house || isShop ? 'paint' : 'trim', trimT = house ? [0.93, 0.92, 0.88] : A.trim;
    const h = B.h, t = B.t || 0, pitched = !!B.r;
    const rings = B.p.map((r, k) => { let a = 0; for (let i = 0; i < r.length; i++) { const q = r[(i + 1) % r.length]; a += r[i][0] * q[1] - q[0] * r[i][1]; } return (a > 0) === (k === 0) ? r : r.slice().reverse(); });
    const party = {}; (B.bl || []).forEach(e => { let i = e[1]; const r = B.p[e[0]]; if (rings[e[0]] !== r) i = (r.length * 2 - 2 - i) % r.length; party[e[0] + '_' + i] = 1; });
    const par = pitched || B.mz ? 0 : B.s === 'garage' ? 1.0 : house ? 0.25 : 0.7, top = h + par;
    // which edges carry a gable
    const gables = [];
    (B.r || []).forEach(f => { if (f[0]) gables.push(f[1]); });
    const gableOf = (p, q) => gables.find(g => { let a = 0, d = 0; g.forEach(v => { if (v[2] < 0.05) { if (Math.hypot(v[0] - p[0], v[1] - p[1]) < 0.15) a = 1; if (Math.hypot(v[0] - q[0], v[1] - q[1]) < 0.15) d = 1; } }); return a && d; });
    // archways through the building: where their middle lines cross the walls
    const opens = [];
    (B.ps || []).forEach((ps, pi) => {
      const hit = [];
      rings.forEach((r, ri) => r.forEach((p, i) => {
        const q = r[(i + 1) % r.length], dx = q[0] - p[0], dy = q[1] - p[1], ex = ps[2] - ps[0], ey = ps[3] - ps[1], el = Math.hypot(ex, ey), D = dx * ey - dy * ex; if (Math.abs(D) < 1e-6) return;
        const u = ((ps[0] - p[0]) * ey - (ps[1] - p[1]) * ex) / D, v = ((ps[0] - p[0]) * dy - (ps[1] - p[1]) * dx) / D;
        if (u > 0 && u < 1 && v > -1.2 / el && v < 1 + 1.2 / el) hit.push({ ri, i, s: u * Math.hypot(dx, dy), L: Math.hypot(dx, dy), v, x: p[0] + dx * u, y: p[1] + dy * u, tx: dx / Math.hypot(dx, dy), ty: dy / Math.hypot(dx, dy) });
      }));
      hit.sort((a, d) => a.v - d.v); if (hit.length < 2) return;
      const a = hit[0], z = hit[hit.length - 1], wd = Math.min(B.pw || 3.4, a.L - 1.0, z.L - 1.0); if (wd < 1.6) return;
      const ht = B.ph || Math.min(4.4, A.gf - 0.3, h - 0.6);
      [a, z].forEach(e => { e.w = wd; e.ht = ht; e.s = Math.max(wd / 2 + 0.4, Math.min(e.L - wd / 2 - 0.4, e.s)); const p = rings[e.ri][e.i]; e.x = p[0] + e.tx * e.s; e.y = p[1] + e.ty * e.s; e.gy = T.ground(e.x, e.y) - base; opens.push(e); });
      T.tunnel(b, a, z, base, B, A, tint);
    });

    rings.forEach((r, ri) => {
      const n = r.length;
      // how far each corner moves when the outline is pushed out by one metre
      const mit = r.map((p, i) => {
        const a = r[(i + n - 1) % n], q = r[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(q[1] - p[1]) / l2, -(q[0] - p[0]) / l2], k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
        const m = k > 0.35 ? 1 / k : 1 / 0.35; return [(n1[0] + n2[0]) * m, (n1[1] + n2[1]) * m];
      });
      for (let i = 0; i < n; i++) {
        const p = r[i], q = r[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 0.05) continue;
        const tx = dx / L, ty = dy / L, N = [ty, 0, tx], isParty = party[ri + '_' + i];   // out of the wall, in the world
        const gmin = Math.min(T.ground(p[0], p[1]), T.ground(q[0], q[1]), T.ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) - base, low = Math.min(-0.6, gmin - 1.0);
        const at = (s, v) => [p[0] + tx * s, base + v, -(p[1] + ty * s)];
        const slab = (s0, s1, v0, v1, o, LL) => { const l = LL === undefined ? s1 - s0 : LL; if (B.vine && !isParty) B.vine.push([p[0], p[1], tx, ty, L, s0, s1, v0, v1, o, l, top]); w.poly([at(s0, v0), at(s1, v0), at(s1, v1), at(s0, v1)], N, [[s0 - o, v0, l, top], [s1 - o, v0, l, top], [s1 - o, v1, l, top], [s0 - o, v1, l, top]], st, seed, tint); };
        const ops = opens.filter(e => e.ri === ri && e.i === i).sort((a, d) => a.s - d.s);
        let s0 = 0;
        const blank = isParty || L < 1.4;
        ops.forEach(e => {
          const a = e.s - e.w / 2, z = e.s + e.w / 2, g = Math.max(0.5, 0.7), hi = e.gy + e.ht + g;
          if (a - g > s0 + 0.05) slab(s0, a - g, low, top, s0, blank ? 0 : undefined);
          else if (a > s0) slab(s0, a, low, top, s0, 0);
          const l0 = Math.max(s0, a - g), l1 = Math.min(L, z + g);
          slab(l0, a, low, hi, l0, 0); slab(z, l1, low, hi, l0, 0);
          // the wall over the arch, up to a level line
          const m = 12, pt = stone ? 0.34 : 0; let pr = null;
          for (let k = 0; k <= m; k++) { const u = k / m * 2 - 1, cu = [e.s + u * e.w / 2, e.gy + (modern ? e.ht : archY(u, e.ht, e.w, pt))]; if (pr) w.poly([at(pr[0], pr[1]), at(cu[0], cu[1]), at(cu[0], hi), at(pr[0], hi)], N, [[pr[0], pr[1], 0, top], [cu[0], cu[1], 0, top], [cu[0], hi, 0, top], [pr[0], hi, 0, top]], st, seed, tint); pr = cu; }
          if (hi < top) slab(l0, l1, hi, top, l0, l1 - l0);
          if (B.vine) B.vine.push([p[0], p[1], tx, ty, L, e.s, e.w, e.gy + e.ht]);
          // a moulding round it
          b.push(); b.move(p[0] + tx * e.s, base + e.gy, -(p[1] + ty * e.s)); b.turn(Math.atan2(N[0], N[2])); b.set(modern ? 'concrete' : 'trim'); b.tint(...A.trim);
          const inn = [], out = []; inn.push([-e.w / 2, -0.6]); out.push([-e.w / 2 - 0.34, -0.6]);
          for (let k = 0; k <= 14; k++) { const u = k / 14 * 2 - 1, y = modern ? e.ht : archY(u, e.ht, e.w, pt); inn.push([u * e.w / 2, y]); out.push([u * (e.w / 2 + 0.34), y + 0.34 * (0.35 + 0.65 * Math.sqrt(1 - u * u * 0.8))]); }
          inn.push([e.w / 2, -0.6]); out.push([e.w / 2 + 0.34, -0.6]);
          for (let k = 1; k < inn.length; k++) { const a1 = inn[k - 1], a2 = inn[k], o1 = out[k - 1], o2 = out[k]; b.quad(o1[0], o1[1], 0.09, a1[0], a1[1], 0.05, a2[0], a2[1], 0.05, o2[0], o2[1], 0.09); b.quad(o2[0], o2[1], -0.02, o1[0], o1[1], -0.02, o1[0], o1[1], 0.09, o2[0], o2[1], 0.09); b.quad(a1[0], a1[1], 0.05, a1[0], a1[1], -0.5, a2[0], a2[1], -0.5, a2[0], a2[1], 0.05); }
          b.pop();
          T.solidWalls.push([p[0] + tx * s0, p[1] + ty * s0, p[0] + tx * a, p[1] + ty * a]);
          s0 = Math.min(L, z + g);
          e.z = z;
          T.solidWalls.push([p[0] + tx * z, p[1] + ty * z, p[0] + tx * s0, p[1] + ty * s0]);
        });
        if (s0 < L - 0.02) { slab(s0, L, low, top, s0, blank ? 0 : undefined); T.solidWalls.push([p[0] + tx * s0, p[1] + ty * s0, q[0], q[1]]); }
        const a = Math.atan2(N[0], N[2]), g = pitched && gableOf(p, q);

        if (pitched && !g && !isParty) {
          // the eaves: the roof carried out past the wall, a board or a stone course under it
          const o = house ? 0.42 : 0.3, y = h, dr = o * Math.min(t, 1.2), m0 = mit[i], m1 = mit[(i + 1) % n];
          const p1 = [p[0] + m0[0] * o, p[1] + m0[1] * o], q1 = [q[0] + m1[0] * o, q[1] + m1[1] * o], e0 = base + y, fh = house ? 0.2 : 0.14;
          b.set(rl); b.tint(...roofTint);
          b.quad(p1[0], e0 - dr, -p1[1], q1[0], e0 - dr, -q1[1], q[0], e0, -q[1], p[0], e0, -p[1]);
          b.set(house ? 'paint' : 'lead'); b.tint(...(house ? trimT : [0.75, 0.75, 0.75]));
          b.quad(p1[0], e0 - dr - fh, -p1[1], q1[0], e0 - dr - fh, -q1[1], q1[0], e0 - dr, -q1[1], p1[0], e0 - dr, -p1[1]);
          b.quad(p[0], e0 - dr - fh, -p[1], q[0], e0 - dr - fh, -q[1], q1[0], e0 - dr - fh, -q1[1], p1[0], e0 - dr - fh, -p1[1]);
        }
        if (g) T.gable(w, b, B, A, st, seed, tint, p, q, L, tx, ty, N, g, t, base, h, { stone: !house, roof: rl, roofTint, trimT, trimKey, blank: isParty, R });
        if (!pitched && par > 0.05) {
          // the parapet: its inner face and its coping
          const d = 0.38, m0 = mit[i], m1 = mit[(i + 1) % n], pi = [p[0] - m0[0] * d, p[1] - m0[1] * d], qi = [q[0] - m1[0] * d, q[1] - m1[1] * d], o = 0.06, po = [p[0] + m0[0] * o, p[1] + m0[1] * o], qo = [q[0] + m1[0] * o, q[1] + m1[1] * o], y1 = base + top, y0 = base + h;
          b.set(modern ? 'concrete' : isShop ? 'trim' : trimKey === 'paint' ? 'paint' : 'trim'); b.tint(...(modern ? [0.86, 0.85, 0.83] : trimT));
          b.quad(po[0], y1 + 0.12, -po[1], qo[0], y1 + 0.12, -qo[1], qi[0], y1 + 0.12, -qi[1], pi[0], y1 + 0.12, -pi[1]);
          b.quad(po[0], y1, -po[1], qo[0], y1, -qo[1], qo[0], y1 + 0.12, -qo[1], po[0], y1 + 0.12, -po[1]);
          b.quad(p[0], y1, -p[1], q[0], y1, -q[1], qo[0], y1, -qo[1], po[0], y1, -po[1]);
          b.quad(qi[0], y0, -qi[1], pi[0], y0, -pi[1], pi[0], y1 + 0.12, -pi[1], qi[0], y1 + 0.12, -qi[1]);
          if (isShop && L > 4 && !isParty) {   // a bracketed cornice along the street
            b.push(); b.move(p[0], y1 - 0.35, -p[1]); b.turn(a); b.set('paint'); b.tint(0.62 + 0.3 * seed, 0.6 + 0.28 * seed, 0.55 + 0.28 * seed);
            b.run([[0, 0], [0.12, 0], [0.16, 0.1], [0.36, 0.2], [0.42, 0.42], [0, 0.42]], 0, L, true); b.pop();
          }
        }
        // dormers on the long slopes of old roofs
        if (pitched && !g && !isParty && L > 9 && T.detail > 0 && (stone && t > 0.75 || house && t > 0.55 && seed > 0.45)) {
          const deep = Math.max(0, ...(B.r.filter(f => !f[0] && f[1].some(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < 0.15 && v[2] < 0.05) && f[1].some(v => Math.hypot(v[0] - q[0], v[1] - q[1]) < 0.15 && v[2] < 0.05)).map(f => Math.max(...f[1].map(v => v[2])))));
          const rise = Math.min(deep * t, B.c || 99);
          if (rise > 3.6) {
            const bays = Math.max(1, Math.floor((L - 0.5) / A.bay + 0.25)), bw = L / bays, every = seed > 0.6 ? 3 : 2;
            for (let k = 1; k < bays - 1; k += every) { const s = (k + 0.5) * bw; if (s < deep * 0.8 || s > L - deep * 0.8) continue; T.dormer(w, b, B, A, st, seed, tint, at, N, a, s, h, t, rl, roofTint, house, trimT); }
          }
        }
        // buttresses down the walls of the grander Gothic halls
        if (stone && !isParty && L > 14 && h > 11 && B.s !== 'brickgothic' && B.s !== 'brownstone' && B.s !== 'victorian' && !ops.length && seed < 0.5) {
          const bays = Math.max(1, Math.floor((L - 0.5) / A.bay + 0.25)), bw = L / bays;
          for (let k = 2; k < bays - 1; k += 2) { b.push(); b.move(p[0] + tx * k * bw, base, -(p[1] + ty * k * bw)); b.turn(a); b.set(A.wall); b.tint(tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.8); const bh = Math.min(h * 0.62, 9); b.box(-0.3, low, 0, 0.3, bh * 0.55, 0.75, 'yz'); b.box(-0.3, bh * 0.55, 0, 0.3, bh, 0.42, 'yz'); b.set('trim'); b.tint(...A.trim); b.quad(-0.34, bh * 0.55 - 0.05, 0.82, 0.34, bh * 0.55 - 0.05, 0.82, 0.34, bh * 0.55 + 0.5, 0.42, -0.34, bh * 0.55 + 0.5, 0.42); b.quad(-0.34, bh - 0.05, 0.5, 0.34, bh - 0.05, 0.5, 0.34, bh + 0.6, 0, -0.34, bh + 0.6, 0); b.pop(); }
        }
      }
    });

    // a mansard: a steep skirt of slate or zinc with windows in it, a low zinc roof on top, chimneys along the walls between neighbours
    if (B.mz) { T.mansard(w, b, B, A, st, seed, tint, rings, party, R); if (B.tw) B.tw.forEach(q => T.block(w, b, B, A, st, seed, tint, q, base, h, stone, modern, rl, roofTint, R)); T.info = { b, w, base, A, st, seed, tint, a: 0 }; return c; }

    // the roof
    if (pitched) {
      b.set(rl); b.tint(...roofTint);
      B.r.forEach(f => { if (f[0]) return; const v = f[1].map(q => [q[0], base + h + Math.min(q[2] * t, B.c || 99), q[1]]); T.flat(b, v); });
      if (!modern && !isShop) T.chimneys(b, B, A, R, base, h, t, tint, house);
    } else {
      b.set(rl); b.tint(0.9, 0.9, 0.9); const y = base + h;
      T.lid(b, rings, y);
      // machinery on the big modern roofs
      const area = Math.abs(ringArea(rings[0]));
      if ((modern || isShop) && area > 260 && !(B.tw && B.tw.length) && T.detail > 0) {
        const m = Math.min(5, 1 + Math.floor(area / 500));
        for (let k = 0, tries = 0; k < m && tries < 30; tries++) {
          const x = cx + (R() - 0.5) * 24, yy = cy + (R() - 0.5) * 24; if (!inside(x, yy, rings) || edgeDist(x, yy, rings) < 3.4) continue; k++;
          b.push(); b.move(x, y, -yy); b.turn(edgeAngle(rings[0])); const l = R.range(1.4, 3), d = R.range(1.2, 2.2), hh = R.range(1.1, 2); b.set('panel'); b.tint(0.92); b.box(-l, 0.25, -d, l, hh, d, 'y'); b.set('iron'); b.tint(2.5); b.box(-l + 0.2, 0, -d + 0.2, l - 0.2, 0.25, d - 0.2, 'yY'); b.cyl(d * 0.5, d * 0.5, hh, hh + 0.25, 14); b.pop();
        }
      }
    }
    // towers and raised blocks
    (B.tw || []).forEach((q, k) => T.block(w, b, B, A, st, seed, tint, q, base, h, stone, modern, rl, roofTint, R));
    T.info = { b, w, base, A, st, seed, tint, a: 0 };
    return c;
  };

  TP.mansard = function (w, b, B, A, st, seed, tint, rings, party, R) {
    const T = this, base = B.g, h = base + B.h, rise = B.mz[0], top = h + rise, C = A.trim, det = T.detail, zinc = [0.64 + 0.2 * R(), 0.66 + 0.2 * R(), 0.69 + 0.2 * R()], skirt = seed < 0.55 || B.s === 'classic' ? 'slate' : 'zinc', st1 = skirt === 'slate' ? [0.92 + 0.2 * R(), 0.94 + 0.18 * R(), 1.0 + 0.1 * R()] : zinc, tall = B.h > 14;
    const quad = (p, y0, q, y1, c, y2, d, y3) => b.quad(p[0], y0, -p[1], q[0], y1, -q[1], c[0], y2, -c[1], d[0], y3, -d[1]);
    rings.forEach((r, ri) => {
      const n = r.length, turned = r !== B.p[ri], inn = turned ? B.mz[1][ri].slice().reverse() : B.mz[1][ri];
      for (let i = 0; i < n; i++) {
        const p = r[i], q = r[(i + 1) % n], a = inn[i], c = inn[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.05) continue; const tx = (q[0] - p[0]) / L, ty = (q[1] - p[1]) / L, N = [ty, 0, tx], ang = Math.atan2(N[0], N[2]), near = Math.min(det, 2);
        if (party[ri + '_' + i]) {   // against the neighbour: bare rendered wall, and the flues of both houses in one long stack
          b.set('stucco'); b.tint(0.86, 0.80, 0.71); quad(p, h, q, h, c, top + 0.05, a, top + 0.05); const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
          if (l > 3.2 && R() < 0.86) { const m = l > 9 && R() < 0.8 ? 2 : 1; for (let k = 0; k < m; k++) { const len = Math.min(l - 1, R.range(1.7, 3.8)), s = m > 1 ? (k ? 0.74 : 0.26) : R.range(0.35, 0.65); T.flues(b, a[0] + (c[0] - a[0]) * s - ty * 0.02, a[1] + (c[1] - a[1]) * s + tx * 0.02, Math.atan2(ty, tx), top - 0.6, len, R.range(1.9, 3.1), R); } }
          continue;
        }
        b.set(skirt); b.tint(...st1); quad(p, h + 0.12, q, h + 0.12, c, top, a, top);
        // the roll of zinc where the two slopes meet
        if (det > 0 && L > 1.5) { b.set('zinc'); b.tint(...zinc.map(v => v * 1.06)); const o = 0.1, a1 = [a[0] + ty * o, a[1] - tx * o], c1 = [c[0] + ty * o, c[1] - tx * o]; quad(a1, top - 0.16, c1, top - 0.16, c1, top + 0.06, a1, top + 0.06); quad(a1, top + 0.06, c1, top + 0.06, c, top + 0.09, a, top + 0.09); }
        if (L > 1.2) {   // the cornice, with the gutter behind it
          b.push(); b.move(p[0], 0, -p[1]); b.turn(ang); b.set('trim'); b.tint(...C); const o = tall ? 0.52 : 0.34; if (det > 0) b.run([[0, h - 0.55], [0.06, h - 0.55], [0.09, h - 0.36], [o * 0.62, h - 0.2], [o * 0.7, h - 0.12], [o, h - 0.06], [o, h + 0.12], [0, h + 0.14]], ri ? 0 : -0.02, L + (ri ? 0 : 0.02), true); else b.quad(0, h - 0.4, 0.3, L, h - 0.4, 0.3, L, h + 0.13, 0.3, 0, h + 0.13, 0.3);
          // iron balconies the length of the front, at the second floor and the fifth
          if (det > 0 && B.s === 'haussmann' && ri === 0 && L > 6.5 && tall) {
            const nf = 1 + Math.floor((B.h - A.gf - 0.25) / A.fh + 0.12); [1, nf - 2].forEach((f, k) => { if (f < 1 || k && f < 3 || !k && seed > 0.86) return; const y = base + A.gf + f * A.fh, d = 0.72; b.set('trim'); b.tint(...C); b.box(0.25, y - 0.2, 0, L - 0.25, y, d, 'z'); if (det > 1) { const m = Math.max(1, Math.floor((L - 0.5) / A.bay + 0.25)), bw = L / m; for (let j = 0; j <= m; j++) { const x = Math.min(L - 0.5, Math.max(0.3, j * bw - 0.1)); b.quad(x, y - 0.72, 0.02, x + 0.2, y - 0.72, 0.02, x + 0.2, y - 0.2, d - 0.1, x, y - 0.2, d - 0.1); b.tri(x + 0.2, y - 0.72, 0.02, x + 0.2, y - 0.2, 0.02, x + 0.2, y - 0.2, d - 0.1); b.tri(x, y - 0.72, 0.02, x, y - 0.2, d - 0.1, x, y - 0.2, 0.02); } }
              const G = T.lace(p[0], p[1]), P = (s, z, v) => [p[0] + tx * s + ty * z, y + v, -(p[1] + ty * s - tx * z)], k2 = [0.014, 0.015, 0.017]; G.face(P(0.3, d - 0.05, 0), P(L - 0.3, d - 0.05, 0), P(L - 0.3, d - 0.05, 1.0), P(0.3, d - 0.05, 1.0), 0, 0, (L - 0.6) / 0.13, 1, 3, 0.16, k2); G.face(P(0.3, 0, 0), P(0.3, d - 0.05, 0), P(0.3, d - 0.05, 1.0), P(0.3, 0, 1.0), 0, 0, 5, 1, 3, 0.16, k2); G.face(P(L - 0.3, d - 0.05, 0), P(L - 0.3, 0, 0), P(L - 0.3, 0, 1.0), P(L - 0.3, d - 0.05, 1.0), 0, 0, 5, 1, 3, 0.16, k2); });
          }
          b.pop();
        }
        // windows standing in the slope, over the windows below
        if (L > 2.2 && rise > 2.6) {
          const m = Math.max(1, Math.floor((L - 0.5) / A.bay + 0.25)), bw = L / m, every = m > 5 && seed > 0.7 ? 2 : 1, ins = Math.abs((a[0] - p[0]) * ty - (a[1] - p[1]) * tx), sl = Math.max(0.12, ins / rise), s0 = (a[0] - p[0]) * tx + (a[1] - p[1]) * ty, s1 = L + (c[0] - q[0]) * tx + (c[1] - q[1]) * ty, hw = 0.72, hh = Math.min(2.25, rise * 0.62), y0 = 0.42, X = N[2], Z = -N[0];
          for (let k = 0; k < m; k += every) { const s = (k + 0.5) * bw; if (s < Math.max(0, s0) + hw + 0.05 || s > Math.min(L, s1) - hw - 0.05) continue; if (det < 1 && k % 2) continue;
            const zf = -0.16, O = [p[0] + tx * s, h, -(p[1] + ty * s)], Q = (x, y, z) => [O[0] + X * x + N[0] * z, O[1] + y, O[2] + Z * x + N[2] * z], back = y => -sl * y, LL = Math.max(A.bay * 0.8, hw * 2), v0 = A.gf + A.fh + A.win[2][3] - 0.16, HH = -(A.gf + A.fh * 2.4), f = (x, y) => [x + LL / 2, v0 + y, LL, HH];
            w.poly([Q(-hw, y0, zf), Q(hw, y0, zf), Q(hw, y0 + hh, zf), Q(-hw, y0 + hh, zf)], N, [f(-hw, 0), f(hw, 0), f(hw, hh), f(-hw, hh)], st, seed, skirt === 'zinc' && seed > 0.8 ? [0.8, 0.86, 0.95] : tint);
            b.push(); b.move(O[0], O[1], O[2]); b.turn(ang); b.set('zinc'); b.tint(...zinc); const yt = y0 + hh, zb = back(yt), zc = back(y0);
            b.quad(hw, y0, zf, hw, y0, zc, hw, yt, zb, hw, yt, zf); b.quad(-hw, y0, zc, -hw, y0, zf, -hw, yt, zf, -hw, yt, zb);
            const o = 0.09, zz = zf + 0.12, e = det > 0 ? [[-hw - o, yt], [-hw * 0.5, yt + 0.24], [hw * 0.5, yt + 0.24], [hw + o, yt]] : [[-hw - o, yt], [hw + o, yt + 0.02]]; for (let j = 1; j < e.length; j++) { const u = e[j - 1], v = e[j]; b.quad(u[0], u[1], zz, v[0], v[1], zz, v[0], v[1], back(v[1]) - 0.02, u[0], u[1], back(u[1]) - 0.02); b.quad(u[0], yt - 0.06, zz, v[0], yt - 0.06, zz, v[0], v[1], zz, u[0], u[1], zz); } b.pop();
          }
        }
      }
    });
    // the low roof on top
    b.set('zinc'); b.tint(...zinc); const pitch = 0.2 + 0.1 * R();
    if (B.mr) B.mr.forEach(v => T.flat(b, v.map(q => [q[0], top + q[2] * pitch, q[1]]))); else T.lid(b, B.mz[1], top);
    // hatches and skylights
    if (det > 0 && B.mr) { const big = B.mr.filter(v => v.length > 2).map(v => { let x = 0, y = 0, z = 0; v.forEach(q => { x += q[0] / v.length; y += q[1] / v.length; z += q[2] / v.length; }); return [x, y, z, Math.abs(ringArea(v))]; }).filter(q => q[3] > 26); big.forEach((q, k) => { if (R() > 0.55) return; b.push(); b.move(q[0], top + q[2] * pitch, -q[1]); b.turn(edgeAngle(rings[0])); b.set('zinc'); b.tint(0.5); const l = R.range(0.5, 1.3), d = R.range(0.4, 0.9); b.box(-l, -0.3, -d, l, 0.26, d, 'yY'); b.set('pane'); b.tint(1.6, 1.8, 2.0); b.quad(-l, 0.26, d, l, 0.26, d, l, 0.3, -d, -l, 0.3, -d); b.pop(); }); }
  };
  // a long thin stack of flues with its row of clay pots
  TP.flues = function (b, x, y, turn, z, len, hh, R) {
    const v = R.range(0.72, 1.0), t = 0.27; b.push(); b.move(x, z, -y); b.turn(turn); const brick = R() < 0.3; b.set(brick ? 'brick' : 'stucco'); b.tint(...(brick ? [0.9 * v, 0.76 * v, 0.68 * v] : [0.92 * v, 0.85 * v, 0.75 * v])); b.box(-len / 2, 0, -t, len / 2, hh, t, 'yY'); b.set('stucco'); b.tint(0.8 * v, 0.76 * v, 0.7 * v); b.box(-len / 2 - 0.06, hh, -t - 0.06, len / 2 + 0.06, hh + 0.14, t + 0.06, '');
    const n = Math.max(2, Math.round(len / (this.detail > 1 ? 0.36 : 0.6))), k = this.detail > 1 ? 7 : 5; b.set(S.layer.tile === undefined ? 'stucco' : 'brown'); if (this.detail > 0) for (let i = 0; i < n; i++) { const e = R(), pv = R.range(0.7, 1.15); if (e < 0.1) continue; b.tint(1.25 * pv, 0.62 * pv, 0.42 * pv); b.push(); b.move(-len / 2 + (i + 0.5) * len / n, hh + 0.14, 0); b.prism(k, 0.12, 0.095, 0, e < 0.25 ? 0.75 : 0.42, 0.3, ''); b.tint(0.12, 0.1, 0.09); b.prism(k, 0.095, 0.0, e < 0.25 ? 0.75 : 0.42, (e < 0.25 ? 0.75 : 0.42) - 0.02, 0.3, ''); b.pop(); }
    b.pop();
  };

  // a flat many-sided face given as [x, height, y] corners, facing up
  TP.flat = function (b, v) {
    const V2 = G.THREE.Vector2, pts = v.map(q => new V2(q[0], q[2])); let tr;
    try { tr = G.THREE.ShapeUtils.triangulateShape(pts, []); } catch (e) { return; }
    tr.forEach(f => {
      let a = v[f[0]], c = v[f[1]], d = v[f[2]]; const cr = (c[0] - a[0]) * (d[2] - a[2]) - (c[2] - a[2]) * (d[0] - a[0]); if (Math.abs(cr) < 1e-5) return;
      if (cr < 0) { const z = c; c = d; d = z; }
      b.tri(a[0], a[1], -a[2], c[0], c[1], -c[2], d[0], d[1], -d[2]);
    });
  };
  TP.lid = function (b, rings, y) {
    const V2 = G.THREE.Vector2, P = rings.map(r => r.map(q => new V2(q[0], q[1]))), all = [].concat(...rings); let tr;
    try { tr = G.THREE.ShapeUtils.triangulateShape(P[0], P.slice(1)); } catch (e) { return; }
    tr.forEach(f => { let a = all[f[0]], c = all[f[1]], d = all[f[2]]; if ((c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]) < 0) { const z = c; c = d; d = z; } b.tri(a[0], y, -a[1], c[0], y, -c[1], d[0], y, -d[1]); });
  };

  // a gable end: the wall carried up into the roof, with a stone coping, or on a house the roof carried out over it
  TP.gable = function (w, b, B, A, st, seed, tint, p, q, L, tx, ty, N, g, t, base, h, o) {
    const s = v => (v[0] - p[0]) * tx + (v[1] - p[1]) * ty, chain = g.map(v => [Math.max(0, Math.min(L, s(v))), Math.min(v[2] * t, B.c || 99)]).sort((a, d) => a[0] - d[0]);
    const pk = chain.reduce((m, v) => v[1] > m[1] ? v : m, [0, 0]), at = (x, y, z) => [p[0] + tx * x + N[0] * (z || 0), base + h + y, -(p[1] + ty * x) + N[2] * (z || 0)];
    const lift = o.stone ? 0.32 : 0, up = chain.map(v => [v[0], v[1]]);
    // the face, with one window of its own if there is room
    const LL = A.bay * 0.8, H = -(A.gf + pk[1] * 0.92), f = v => [v[0] - pk[0] + LL / 2, A.gf + v[1], o.blank || pk[1] < 2.6 ? 0 : LL, H];
    const pts = [at(0, 0)].concat([at(L, 0)], up.slice().reverse().filter(v => v[1] > 0.02).map(v => at(v[0], v[1]))), fs = [f([0, 0]), f([L, 0])].concat(up.slice().reverse().filter(v => v[1] > 0.02).map(f));
    w.poly(pts, N, fs, st, seed, tint);
    b.push(); b.move(p[0], base + h, -p[1]); b.turn(Math.atan2(N[0], N[2]));
    for (let k = 1; k < up.length; k++) {
      const a = up[k - 1], c = up[k]; if (c[0] - a[0] < 0.05) continue;
      if (o.stone) {
        b.set('trim'); b.tint(...A.trim); const z0 = 0.09, z1 = -0.42, l = lift;
        b.quad(a[0], a[1] + l, z0, c[0], c[1] + l, z0, c[0], c[1] + l, z1, a[0], a[1] + l, z1); b.quad(a[0], a[1] - 0.06, z0, c[0], c[1] - 0.06, z0, c[0], c[1] + l, z0, a[0], a[1] + l, z0); b.quad(c[0], c[1] - 0.1, z1, a[0], a[1] - 0.1, z1, a[0], a[1] + l, z1, c[0], c[1] + l, z1);
        b.quad(a[0], a[1] - 0.06, 0, c[0], c[1] - 0.06, 0, c[0], c[1] - 0.06, z0, a[0], a[1] - 0.06, z0);
      } else {
        const z = 0.34, d = 0.17, ex = 0.36; let a0 = a[0], a1 = a[1], c0 = c[0], c1 = c[1]; const sl = (c1 - a1) / (c0 - a0);
        if (k === 1 && sl > 0.05) { a0 -= ex; a1 -= ex * sl; } if (k === up.length - 1 && sl < -0.05) { c0 += ex; c1 += ex * sl; }
        b.set(o.roof); b.tint(...o.roofTint); b.quad(a0, a1, z, c0, c1, z, c0, c1, -0.05, a0, a1, -0.05);
        b.set('paint'); b.tint(...o.trimT); b.quad(a0, a1 - d, z, c0, c1 - d, z, c0, c1, z, a0, a1, z); b.quad(a0, a1 - d, 0, c0, c1 - d, 0, c0, c1 - d, z, a0, a1 - d, z);
      }
    }
    if (o.stone) {
      b.set('trim'); b.tint(...A.trim);
      [[0, 1], [L, -1]].forEach(e => { b.box(e[0] - (e[1] > 0 ? 0.12 : 0.5), -0.35, -0.42, e[0] + (e[1] > 0 ? 0.5 : 0.12), lift + 0.12, 0.14); });
      if (pk[1] > 2) { b.push(); b.move(pk[0], pk[1] + lift - 0.05, -0.16); b.box(-0.2, 0, -0.2, 0.2, 0.3, 0.2, 'y'); if (STONE[B.s]) { b.prism(4, 0.17, 0.03, 0.3, 1.2, Math.PI / 4, ''); b.push(); b.move(0, 1.2, 0); b.ball(0.09, 6); b.pop(); } b.pop(); }
    }
    b.pop();
  };

  TP.dormer = function (w, b, B, A, st, seed, tint, at, N, a, s, h, t, rl, roofTint, house, trimT) {
    const wd = house ? 1.7 : 2.0, ht = 1.75, y0 = 0.75, z0 = -(y0 / t) - 0.02, base = B.g, W3 = A.win[2], dw = wd / 2, dh = dw * (house ? 0.8 : 1.15), O = at(s, h + y0), zr = -(ht + dh) / t, zc = -ht / t;
    const X = N[2], Z = -N[0], P = (x, y, z) => [O[0] + X * x + N[0] * (z0 + z), O[1] + y, O[2] + Z * x + N[2] * (z0 + z)];
    const LL = Math.max(A.bay * 0.8, wd), v0 = A.gf + A.fh + W3[3] - 0.22, H = -(A.gf + A.fh * 2.4), f = (x, y) => [x + LL / 2, v0 + y, LL, H];
    w.poly([P(-dw, 0, 0), P(dw, 0, 0), P(dw, ht, 0), P(0, ht + dh, 0), P(-dw, ht, 0)], N, [f(-dw, 0), f(dw, 0), f(dw, ht), f(0, ht + dh), f(-dw, ht)], st, seed, tint);
    b.push(); b.move(O[0], O[1], O[2]); b.turn(a); b.move(0, 0, z0);
    b.set(house ? A.wall : rl); b.tint(...(house ? tint.map(v => v * 0.78) : roofTint));
    b.tri(dw, 0, 0, dw, ht, zc, dw, ht, 0); b.tri(-dw, 0, 0, -dw, ht, 0, -dw, ht, zc);
    b.set(rl); b.tint(...roofTint); const o = house ? 0.18 : 0.08, z = house ? 0.22 : 0.06, k = dh / dw;
    b.quad(dw + o, ht - o * k, z, dw + o, ht - o * k, zc, 0, ht + dh, zr, 0, ht + dh, z); b.quad(-dw - o, ht - o * k, zc, -dw - o, ht - o * k, z, 0, ht + dh, z, 0, ht + dh, zr);
    b.set(house ? 'paint' : 'trim'); b.tint(...(house ? trimT : A.trim));
    b.quad(0, ht + dh - 0.16, z, dw + o, ht - o * k - 0.16, z, dw + o, ht - o * k, z, 0, ht + dh, z); b.quad(-dw - o, ht - o * k - 0.16, z, 0, ht + dh - 0.16, z, 0, ht + dh, z, -dw - o, ht - o * k, z);
    b.pop();
  };

  TP.chimneys = function (b, B, A, R, base, h, t, tint, house) {
    // stand them on the highest, longest ridges
    const pts = []; B.r.forEach(f => { if (f[0]) return; const v = f[1]; v.forEach((q, i) => { const r = v[(i + 1) % v.length]; const l = Math.hypot(q[0] - r[0], q[1] - r[1]); if (q[2] > 2.2 && r[2] > 2.2 && Math.abs(q[2] - r[2]) < 0.4 && l > 3) pts.push([l, q, r]); }); });
    if (!pts.length) return; pts.sort((a, c) => c[0] - a[0]);
    const seen = [], max = house ? 2 : 1 + Math.floor(pts.reduce((s, q) => s + q[0], 0) / 2 / 22);
    for (let k = 0; k < pts.length && seen.length < max; k++) {
      const [l, q, r] = pts[k], m = house ? (R() < 0.6 ? 1 : 2) : Math.max(1, Math.round(l / 20));
      for (let j = 0; j < m && seen.length < max; j++) {
        const f = house ? (j ? 0.9 : 0.1) : (j + 0.5) / m + (R() - 0.5) * 0.12, x = q[0] + (r[0] - q[0]) * f, y = q[1] + (r[1] - q[1]) * f; if (seen.some(e => Math.hypot(e[0] - x, e[1] - y) < 6)) continue; seen.push([x, y]);
        const top = base + h + Math.min(q[2] * t, B.c || 99);
        b.push(); b.move(x, top - 1.3, -y); b.turn(Math.atan2(r[1] - q[1], r[0] - q[0])); b.set(house ? 'brick' : A.wall === 'clap' ? 'brick' : A.wall); b.tint(...(house ? [0.75, 0.72, 0.7] : tint.map(v => v * 0.8)));
        b.chimney(house ? 0.95 : 1.7, house ? 0.6 : 0.95, house ? 2.5 : 3.9, house ? 1 : 3); b.pop();
      }
    }
  };

  // a block that stands up through the roof: a battlemented tower on old buildings, a plant room on new ones
  TP.block = function (w, b, B, A, st, seed, tint, q, base, h, stone, modern, rl, roofTint, R) {
    let p = q.p; if (ringArea(p) < 0) p = p.slice().reverse();
    const n = p.length, sx = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), sy = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), slim = sx * sy < 130 && Math.max(sx, sy) < 2.2 * Math.min(sx, sy), tower = slim && !modern && !HOUSE[B.s] && B.s !== 'shop' && q.h > h + 4, v0 = tower || q.w ? -1 : Math.max(0, h - 1), top = q.h;
    const plain = !tower && !q.w && (modern || q.h - h < 4.5);
    for (let i = 0; i < n; i++) {
      const a = p[i], c = p[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]), N = [(c[1] - a[1]) / L, 0, (c[0] - a[0]) / L];
      const LL = plain ? 0 : L, tx = (c[0] - a[0]) / L, ty = (c[1] - a[1]) / L, part = (s0, s1, lo) => { if (s1 - s0 > 0.01) w.poly([[a[0] + tx * s0, base + lo, -(a[1] + ty * s0)], [a[0] + tx * s1, base + lo, -(a[1] + ty * s1)], [a[0] + tx * s1, base + top, -(a[1] + ty * s1)], [a[0] + tx * s0, base + top, -(a[1] + ty * s0)]], N, [[s0, lo, LL, top], [s1, lo, LL, top], [s1, top, LL, top], [s0, top, LL, top]], st, seed, modern && plain ? [0.9, 0.9, 0.9] : tint); };
      // a tower stands open where an archway goes through its foot
      let way = null; if (tower) this.passages.forEach(q => { const ex = q[2] - q[0], ey = q[3] - q[1], D = tx * ey - ty * ex; if (q.length < 6 || Math.abs(D) < 1e-6) return; const s = ((q[0] - a[0]) * ey - (q[1] - a[1]) * ex) / D, v = ((q[0] - a[0]) * ty - (q[1] - a[1]) * tx) / D; if (s > q[4] / 2 && s < L - q[4] / 2 && v > -0.12 && v < 1.12) way = [s - q[4] / 2, s + q[4] / 2, q[5] - base]; });
      if (way) { part(0, way[0], v0); part(way[0], way[1], way[2]); part(way[1], L, v0); T_push(this, a, [a[0] + tx * way[0], a[1] + ty * way[0]]); T_push(this, [a[0] + tx * way[1], a[1] + ty * way[1]], c); }
      else { part(0, L, v0); if (tower) T_push(this, a, c); }
      b.push(); b.move(a[0], base + top, -a[1]); b.turn(Math.atan2(N[0], N[2])); b.set(stone ? A.wall : 'trim'); b.tint(...(stone ? tint.map(v => v * 0.8) : A.trim));
      if (tower && stone) { b.battlement(L, 0.4, {}); }
      else { b.box(-0.05, 0, -0.35, L + 0.05, 0.5, 0.05); }
      b.pop();
    }
    b.set(rl === 'slate' || rl === 'shingle' ? 'lead' : rl); b.tint(0.85); this.lid(b, [p], base + top + 0.02);
    if (tower && q.k - q.h > 4 && !stone) { b.set(rl); b.tint(...roofTint); const cx = (p[0][0] + p[2][0]) / 2, cy = (p[0][1] + p[2][1]) / 2; for (let i = 0; i < n; i++) { const a = p[i], c = p[(i + 1) % n]; b.tri(a[0], base + top + 0.4, -a[1], c[0], base + top + 0.4, -c[1], cx, base + q.k + 1, -cy); } }
  };
  function T_push(T, a, c) { T.solidWalls.push([a[0], a[1], c[0], c[1]]); }

  // the way through between two archways
  TP.tunnel = function (b, a, z, base, B, A, tint) {
    const m = 12, pt = STONE[B.s] ? 0.34 : 0, flat = MODERN[B.s], ring = e => { const o = [[-1, -0.8]]; for (let k = 0; k <= m; k++) { const u = k / m * 2 - 1; o.push([u, flat ? e.ht : archY(u, e.ht, e.w, pt)]); } o.push([1, -0.8]); return o.map(q => [e.x + e.tx * q[0] * e.w / 2, base + e.gy + q[1], -(e.y + e.ty * q[0] * e.w / 2)]); };
    const ra = ring(a), rz = ring(z).reverse(), n = ra.length, len = Math.hypot(a.x - z.x, a.y - z.y), ribs = Math.max(1, Math.round(len / 4));
    b.set(A.wall === 'schist' ? 'trim' : A.wall); b.tint(...tint.map(v => v * 0.78));
    for (let k = 1; k < n; k++) b.quad(ra[k][0], ra[k][1], ra[k][2], ra[k - 1][0], ra[k - 1][1], ra[k - 1][2], rz[k - 1][0], rz[k - 1][1], rz[k - 1][2], rz[k][0], rz[k][1], rz[k][2]);
    if (STONE[B.s] && this.detail > 0) for (let j = 1; j < ribs; j++) {   // stone ribs across the vault
      const f = j / ribs, d = 0.16 / len, mid = (k, g, s) => { const x = ra[k], y = rz[k], cx = [(ra[0][0] + ra[n - 1][0]) / 2, (ra[0][2] + ra[n - 1][2]) / 2], dx = [(rz[0][0] + rz[n - 1][0]) / 2, (rz[0][2] + rz[n - 1][2]) / 2]; const q = [x[0] + (y[0] - x[0]) * g, x[1] + (y[1] - x[1]) * g, x[2] + (y[2] - x[2]) * g], c0 = cx[0] + (dx[0] - cx[0]) * g, c1 = cx[1] + (dx[1] - cx[1]) * g; return [c0 + (q[0] - c0) * s, q[1] - (1 - s) * 1.6, c1 + (q[2] - c1) * s]; };
      b.set('trim'); b.tint(...A.trim);
      for (let k = 1; k < n; k++) { const p0 = mid(k - 1, f - d, 0.93), p1 = mid(k, f - d, 0.93), p2 = mid(k, f + d, 0.93), p3 = mid(k - 1, f + d, 0.93), o0 = mid(k - 1, f - d, 1), o1 = mid(k, f - d, 1), o2 = mid(k, f + d, 1), o3 = mid(k - 1, f + d, 1); b.quad(...p1, ...p0, ...p3, ...p2); b.quad(...o1, ...o0, ...p0, ...p1); b.quad(...o3, ...o2, ...p2, ...p3); }
    }
    const e = (p, q) => this.solidWalls.push([p[0], -p[2], q[0], -q[2]]); e(ra[0], rz[0]); e(ra[n - 1], rz[n - 1]);
    this.passages.push([a.x, a.y, z.x, z.y, a.w, base + Math.max(a.gy + a.ht, z.gy + z.ht)]);
  };

  /* ---------- doors ---------- */
  // Paths end at doors. Each door takes the place of the window nearest to where its path stops.
  TP.doorways = function () {
    const T = this, list = T.place.buildings, ends = [], done = {};
    T.place.ways.forEach(w => { if (w[0] !== 'f') return; const a = w[4]; ends.push(a[0], a[a.length - 1]); });
    const near = (x, y, only) => {
      let best = null;
      list.forEach((B, no) => {
        if (B.hand || only !== undefined && only !== no) return; const bb = B.bb || (B.bb = box(B.p[0])); if (only === undefined && (x < bb[0] - 4 || x > bb[2] + 4 || y < bb[1] - 4 || y > bb[3] + 4)) return;
        B.p.forEach((r0, ri) => { const pos = (ringArea(r0) > 0) === (ri === 0), r = pos ? r0 : r0.slice().reverse(); r.forEach((p, i) => { const q = r[(i + 1) % r.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 3.2) return; const oi = pos ? i : (r.length * 2 - 2 - i) % r.length; if ((B.bl || []).some(e => e[0] === ri && e[1] === oi)) return; const s = Math.max(0, Math.min(L, ((x - p[0]) * dx + (y - p[1]) * dy) / L)), d = Math.hypot(p[0] + dx / L * s - x, p[1] + dy / L * s - y); if (!best || d < best.d) best = { d, no, B, p, q, L, s, tx: dx / L, ty: dy / L }; }); });
      });
      return best;
    };
    const put = e => {
      const B = e.B, A = S.FA[B.s] || S.FA.brick; if (B.s === 'garage') return;
      let bays = Math.floor((e.L - 0.5) / A.bay + 0.25); if (bays < 1) bays = 1; const bw = e.L / bays, k = Math.max(0, Math.min(bays - 1, Math.floor(e.s / bw))), s = (k + 0.5) * bw, x = e.p[0] + e.tx * s, y = e.p[1] + e.ty * s;
      if ((B.ps || []).some(p => Math.min(Math.hypot(p[0] - x, p[1] - y), Math.hypot(p[2] - x, p[3] - y)) < 5)) return; const id = e.no + '_' + Math.round(x) + '_' + Math.round(y); if (done[id]) return; done[id] = 1; done[e.no] = (done[e.no] || 0) + 1;
      T.door(B, A, x, y, e.tx, e.ty, e.no);
    };
    ends.forEach(q => { const e = near(q[0], q[1]); if (e && e.d < 3.2) put(e); });
    // a building no path was drawn to still has a front door: towards its nearest walk or street
    const mids = []; T.place.ways.forEach(w => { const a = w[4]; for (let i = 1; i < a.length; i++) mids.push([(a[i][0] + a[i - 1][0]) / 2, (a[i][1] + a[i - 1][1]) / 2]); });
    list.forEach((B, no) => { if (done[no] || B.hand || B.s === 'garage' || B.s === 'shop') return; const bb = B.bb || (B.bb = box(B.p[0])), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2; let m = null, md = 1e9; mids.forEach(q => { const d = Math.hypot(q[0] - cx, q[1] - cy); if (d < md) { md = d; m = q; } }); if (!m) return; const e = near(m[0], m[1], no); if (e) put(e); });
  };
  TP.door = function (B, A, x, y, tx, ty, no) {
    const N = [ty, 0, tx], c = this.cell(x, y), b = c.b, g = this.ground(x + N[0] * 0.9, y - N[2] * 0.9), up = Math.max(0, Math.min(1.4, B.g + 0.15 - g)), y0 = g + up, st = B.s, R = K.RNG(no * 31 + Math.round(x * 3));
    this.doors.push([x + N[0] * 1.5, y - N[2] * 1.5]);
    b.push(); b.move(x, y0, -y); b.turn(Math.atan2(N[0], N[2]));
    if (MODERN[st]) {   // glazed doors under a thin canopy
      b.set('panel'); b.tint(0.5); b.box(-1.6, -1.2, 0, 1.6, 2.95, 0.12, 'yz'); b.set('pane'); b.tint(1, 1, 1, 0.25); [[-1.42, -0.05], [0.05, 1.42]].forEach(q => b.quad(q[0], 0.12, 0.13, q[1], 0.12, 0.13, q[1], 2.25, 0.13, q[0], 2.25, 0.13)); b.quad(-1.42, 2.36, 0.13, 1.42, 2.36, 0.13, 1.42, 2.84, 0.13, -1.42, 2.84, 0.13);
      b.set('iron'); b.tint(6); b.box(-0.2, 0.85, 0.13, -0.16, 1.45, 0.2); b.box(0.16, 0.85, 0.13, 0.2, 1.45, 0.2); b.set('concrete'); b.tint(0.8); b.box(-2.3, 3.0, 0, 2.3, 3.22, 1.9);
    } else if (st === 'house' || st === 'tudor' || st === 'colonial') {
      b.set('paint'); b.tint(0.93, 0.92, 0.88); b.box(-0.85, 0, 0, 0.85, 2.55, 0.09, 'yz'); const col = R.pick([[0.32, 0.05, 0.05], [0.05, 0.09, 0.14], [0.04, 0.12, 0.08], [0.5, 0.48, 0.42], [0.09, 0.07, 0.06]]); b.tint(...col); b.box(-0.48, 0.02, 0.09, 0.48, 2.12, 0.12, 'yz'); b.tint(col[0] * 1.25, col[1] * 1.25, col[2] * 1.25); [[-0.36, -0.05], [0.05, 0.36]].forEach(q => { b.box(q[0], 0.25, 0.12, q[1], 0.95, 0.14, 'z'); b.box(q[0], 1.15, 0.12, q[1], 1.95, 0.14, 'z'); });
      // a little porch: two posts, a roof, steps
      const pd = 1.35; b.tint(0.93, 0.92, 0.88); b.box(-1.25, 0, pd - 0.16, -1.11, 2.5, pd); b.box(1.11, 0, pd - 0.16, 1.25, 2.5, pd); b.box(-1.4, 2.5, 0, 1.4, 2.75, pd + 0.12); b.set(A.roof); b.tint(0.9); b.quad(-1.5, 2.75, pd + 0.22, 1.5, 2.75, pd + 0.22, 0, 3.45, pd * 0.1, 0, 3.45, pd * 0.1); b.quad(1.5, 2.75, pd + 0.22, 1.5, 2.75, 0, 0, 3.45, 0, 0, 3.45, pd * 0.1); b.quad(-1.5, 2.75, 0, -1.5, 2.75, pd + 0.22, 0, 3.45, pd * 0.1, 0, 3.45, 0);
      b.set('brick'); b.tint(0.8); b.box(-1.4, -1.4, 0, 1.4, 0.0, pd + 0.1, 'z');
    } else {   // a stone doorway with an arched head and oak doors
      const got = STONE[st], w = got ? 2.7 : 2.4, h = got ? 3.5 : 3.3, d = got ? 0.5 : 0.3, wl = st === 'gothic' || st === 'limegothic' || st === 'firestone' ? 'trim' : 'trim'; b.set(wl); b.tint(...A.trim); b.push(); b.move(-w / 2, 0, d);
      b.wall(w, h, d, [{ x: w / 2, y: 0, w: 1.65, h: 2.75, type: got ? 'four' : 'flat', rise: 0.45, fill: K.doorFill({ recess: 0.3, orders: 1 }) }], { sides: true }); b.box(0, -1.4, -d, w, 0, 0, 'y');
      b.quad(0, h, 0, w, h, 0, w, h + 0.4, -d, 0, h + 0.4, -d); b.box(-0.08, h - 0.22, -d, w + 0.08, h, 0.1); b.pop();
    }
    if (up > 0.16) { const n = Math.max(1, Math.round(up / 0.17)), z0 = st === 'house' || st === 'tudor' || st === 'colonial' ? 1.45 : 0.5, wd = MODERN[st] ? 2.2 : 1.5; b.set(MODERN[st] ? 'concrete' : 'trim'); b.tint(0.9, 0.88, 0.84); for (let k = 0; k < n; k++) { const t = up / n * (k + 1), z = z0 + (k + 1) * 0.32; b.box(-wd, -up - 0.4, z - 0.34, wd, -t + up / n, z + 0.9 * (k ? 0 : 0)); } }
    b.pop();
  };

  /* ---------- steps out of doors ---------- */
  // each flight is given by its middle line; the ground rises evenly along it and the treads sit on that
  TP.flights = function () {
    const T = this;
    T.place.steps.forEach(q => {
      const w = q[0], a = q[1]; let L = 0; for (let i = 1; i < a.length; i++) L += Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); if (L < 0.8 || L > 60) return;
      const g0 = T.ground(a[0][0], a[0][1]), g1 = T.ground(a[a.length - 1][0], a[a.length - 1][1]), dh = g1 - g0, n = Math.max(2, Math.round(Math.abs(dh) / 0.155)); if (Math.abs(dh) < 0.3) return;
      const at = d => { for (let i = 1; i < a.length; i++) { const l = Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); if (d <= l || i === a.length - 1) { const f = d / l; return [a[i - 1][0] + (a[i][0] - a[i - 1][0]) * f, a[i - 1][1] + (a[i][1] - a[i - 1][1]) * f, (a[i][0] - a[i - 1][0]) / l, (a[i][1] - a[i - 1][1]) / l]; } d -= l; } };
      const b = T.cell(a[0][0], a[0][1]).b, up = dh > 0; b.set('trim'); b.tint(0.88, 0.86, 0.82);
      for (let k = 0; k < n; k++) {
        const f = up ? k / n : 1 - (k + 1) / n, p = at((f + 0.5 / n) * L), y = Math.min(g0, g1) + Math.abs(dh) * (k + 1) / n, tr = L / n; if (!p) continue;
        const gy = T.ground(p[0], p[1]); b.push(); b.move(p[0], 0, -p[1]); b.turn(Math.atan2(p[3], p[2])); const yy = Math.max(y - 0.02, gy + 0.03); b.box(-tr / 2 - 0.03, yy - 0.5, -w / 2, tr / 2 + 0.03, yy, w / 2, 'y'); b.pop();
      }
      if (n > 4 && w < 12) {   // handrails
        b.set('iron'); b.tint(1.4); [-1, 1].forEach(sd => { let pr = null; for (let k = 0; k <= 4; k++) { const p = at(k / 4 * L), y = g0 + dh * k / 4 + 0.95, x = p[0] - p[3] * sd * (w / 2 - 0.12), yy = p[1] + p[2] * sd * (w / 2 - 0.12); b.push(); b.move(x, y - 1.05, -yy); b.cyl(0.022, 0.022, 0, 1.05, 6); b.pop(); if (pr) bar(b, pr, [x, y, -yy], 0.024); pr = [x, y, -yy]; } });
      }
    });
  };
  // a thin round bar between two points
  function bar(b, p, q, r) {
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], h = Math.hypot(dx, dz), L = Math.hypot(h, dy); b.push(); b.move(p[0], p[1], p[2]); b.turn(Math.atan2(dx, dz)); b.pitch(Math.PI / 2 - Math.atan2(dy, h)); b.cyl(r, r, 0, L, 6); b.pop();
  }
  EX.bar = bar;

  /* ---------- joining up ---------- */
  // the kit keeps one bucket for each surface; here they become one shape whose corners each say which surface they wear
  EX.joinSolid = function (b) {
    const fin = K.finish(b), keys = Object.keys(fin.buckets); let nv = 0, ni = 0; keys.forEach(k => { nv += fin.buckets[k].pos.length / 3; ni += fin.buckets[k].idx.length; }); if (!ni) return null;
    const o = { pos: new Float32Array(nv * 3), nrm: new Int8Array(nv * 4), uv: new Float32Array(nv * 2), layer: new Uint8Array(nv), col: new Uint8Array(nv * 4), idx: new Uint32Array(ni) }; let v = 0, i = 0;
    keys.forEach(id => {
      const q = fin.buckets[id], key = id.indexOf(':') >= 0 ? id.split(':')[1] : id, n = q.pos.length / 3, L = S.layer[key] === undefined ? S.layer.trim : S.layer[key], glass = key === 'glass' || key === 'pane';
      o.pos.set(q.pos, v * 3); o.uv.set(q.uv, v * 2);
      for (let k = 0; k < n; k++) { for (let c = 0; c < 3; c++) { o.nrm[(v + k) * 4 + c] = Math.max(-127, Math.min(127, Math.round(q.nrm[k * 3 + c] * 127))); o.col[(v + k) * 4 + c] = q.col[k * 4 + c]; } o.col[(v + k) * 4 + 3] = glass ? 255 - q.col[k * 4 + 3] : 255; o.layer[v + k] = L; }
      for (let k = 0; k < q.idx.length; k++) o.idx[i + k] = q.idx[k] + v; v += n; i += q.idx.length;
    });
    return o;
  };

  // a great many plain faces, put straight into the finished form (T.cells[id].raw): for a mountain of stone blocks, where joining up would take too long
  const Raw = EX.Raw = function (n) { this.n = 0; this.cap = n || 4096; this.pos = new Float32Array(this.cap * 3); this.nrm = new Int8Array(this.cap * 4); this.uv = new Float32Array(this.cap * 2); this.layer = new Uint8Array(this.cap); this.col = new Uint8Array(this.cap * 4); };
  Raw.prototype.grow = function () { this.cap *= 2; for (const k of ['pos', 'nrm', 'uv', 'layer', 'col']) { const a = this[k], b = new a.constructor(a.length * 2); b.set(a); this[k] = b; } };
  Raw.prototype.v = function (x, y, z, nx, ny, nz, u, v, L, r, g, b) { if (this.n >= this.cap) this.grow(); const n = this.n; this.pos[n * 3] = x; this.pos[n * 3 + 1] = y; this.pos[n * 3 + 2] = z; this.nrm[n * 4] = nx * 127; this.nrm[n * 4 + 1] = ny * 127; this.nrm[n * 4 + 2] = nz * 127; this.uv[n * 2] = u; this.uv[n * 2 + 1] = v; this.layer[n] = L; this.col[n * 4] = r; this.col[n * 4 + 1] = g; this.col[n * 4 + 2] = b; this.col[n * 4 + 3] = 255; this.n++; };
  Raw.prototype.done = function () { const n = this.n, q = n / 4, idx = new Uint32Array(q * 6); if (!n) return null; for (let i = 0; i < q; i++) { const o = i * 4; idx.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6); } return { pos: this.pos.slice(0, n * 3), nrm: this.nrm.slice(0, n * 4), uv: this.uv.slice(0, n * 2), layer: this.layer.slice(0, n), col: this.col.slice(0, n * 4), idx }; };

  function ringArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const q = r[(i + 1) % r.length]; a += r[i][0] * q[1] - q[0] * r[i][1]; } return a / 2; }
  function inside(x, y, rings) { let c = false; rings.forEach(r => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; }); return c; }
  function edgeDist(x, y, rings) { let d = 1e9; rings.forEach(r => r.forEach((p, i) => { const q = r[(i + 1) % r.length], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y)); })); return d; }
  function edgeAngle(r) { let b = 0, a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > b) { b = l; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } }); return a; }
  function box(r) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; r.forEach(q => { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); }); return [a, b, c, d]; }
  Object.assign(EX, { Walls, ringArea, inside, edgeDist, edgeAngle, box });

  // an outline drawn in by d all round, or null where it is too narrow for that
  function drawnIn(r, d) {
    const n = r.length, o = []; for (let i = 0; i < n; i++) { const a = r[(i + n - 1) % n], p = r[i], c = r[(i + 1) % n], l = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, m = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, ax = -(p[1] - a[1]) / l, ay = (p[0] - a[0]) / l, bx = -(c[1] - p[1]) / m, by = (c[0] - p[0]) / m, k = d / Math.max(0.35, 1 + ax * bx + ay * by); o.push([p[0] + (ax + bx) * k, p[1] + (ay + by) * k]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((r[j][0] - r[i][0]) * (o[j][0] - o[i][0]) + (r[j][1] - r[i][1]) * (o[j][1] - o[i][1]) < 0) return null; }
    return ringArea(o) > ringArea(r) * 0.3 ? o : null;
  }

  /* ---------- beyond the edge ---------- */
  // the buildings of the city past the survey (far.json), as plain blocks: [foot, height, style, outline as steps], in half metres
  TP.beyond = function (list, bridges) {
    const T = this, ST = ['federal', 'limemodern', 'glass', 'brickmodern', 'concrete', 'haussmann', 'annexe', 'plain30s', 'cairobrick', 'cairoplaster', , , , 'cairopaint', 'romaochre', 'romapeach', 'romacream', 'romared', 'romabrick'], big = list.reduce((m, q) => Math.max(m, Math.abs(q[3] / 2), Math.abs(q[4] / 2)), 0) > 6000, C2 = big ? 2400 : 700, cells = {};   // a whole city goes into fewer, bigger pieces
    const most = T.detail < 1 ? 4500 : T.detail < 2 ? 12000 : 1e9; if (list.length > most) list = list.slice(0, most);   // the ones that matter most come first
    list.forEach((q, no) => {
      const base = q[0] / 2, h = q[1] / 2, ring = [], yards = []; let x = 0, y = 0, to = ring; for (let i = 3; i < q.length; i += 2) { if (q[i] === null) { yards.push(to = []); i++; } x += q[i] / 2; y += q[i + 1] / 2; to.push([x, y]); } const r = ringArea(ring) < 0 ? ring.reverse() : ring;   // after a null: a courtyard
      if (q[2] === 11 || q[2] === 12) {   // the spire (10 + 1) or dome (10 + 2) on a tower: its outline, drawn in to a point
        const c = cells['far' + Math.floor(x / C2) + '_' + Math.floor(y / C2)] || (cells['far' + Math.floor(x / C2) + '_' + Math.floor(y / C2)] = T.cells['far' + Math.floor(x / C2) + '_' + Math.floor(y / C2)] = { w: new Walls(), b: new K.Builder(0), far: true }), b = c.b, m = q[2] === 12 ? 5 : 1; let cx = 0, cy = 0; r.forEach(p => { cx += p[0] / r.length; cy += p[1] / r.length; }); b.set(q[2] === 12 ? 'lead' : no % 3 ? 'slate' : 'patina'); b.tint(q[2] === 12 ? 1 : 0.9);
        for (let k = 0; k < m; k++) { const f = t => m > 1 ? Math.cos(t / m * Math.PI / 2) : 1 - t, z = t => base + h * (m > 1 ? Math.sin(t / m * Math.PI / 2) : t), a = f(k), e = f(k + 1), ya = z(k), ye = z(k + 1), P = (p, s, y) => [cx + (p[0] - cx) * s, y, -(cy + (p[1] - cy) * s)]; r.forEach((p, i) => { const s = r[(i + 1) % r.length]; if (e < 0.02) b.tri(...P(p, a, ya), ...P(s, a, ya), cx, ye, -cy); else b.quad(...P(p, a, ya), ...P(s, a, ya), ...P(s, e, ye), ...P(p, e, ye)); }); }
        return;
      }
      const id = 'far' + Math.floor(x / C2) + '_' + Math.floor(y / C2), c = cells[id] || (cells[id] = T.cells[id] = { w: new Walls(), b: new K.Builder(0), far: true }), R = K.RNG(no * 7919 + 5), st = ST[q[2]], sid = S.styleId(st), A = S.FA[st], v = R.range(0.58, 0.92), tint = A.wall === 'brick' ? R.pick(BRICKS).map((k, i) => k * v * 1.15 * (big ? [0.88, 1.03, 1.12][i] : 1)) : [v, v * R.range(0.95, 1), v * R.range(0.86, 0.98)], seed = R();
      yards.forEach(g => { if (ringArea(g) > 0) g.reverse(); });
      const inn = q[2] === 5 && h > 9 ? drawnIn(r, 1.7) : null, up = inn ? h - 3.4 : h;   // a Paris house: a steep slate or zinc skirt under a low zinc roof
      [r, ...yards].forEach((g, gi) => g.forEach((p, i) => { const e = g[(i + 1) % g.length], L = Math.hypot(e[0] - p[0], e[1] - p[1]), top = gi ? h : up; if (L < 0.4) return; const LL = L < 3 ? 0 : L; c.w.poly([[p[0], base - 3, -p[1]], [e[0], base - 3, -e[1]], [e[0], base + top, -e[1]], [p[0], base + top, -p[1]]], [(e[1] - p[1]) / L, 0, (e[0] - p[0]) / L], [[0, -3, LL, top], [L, -3, LL, top], [L, top, LL, top], [0, top, LL, top]], sid, seed, tint); }));
      if (inn) {
        const z = R.range(0.46, 0.86), slate = seed < 0.6, near = T.detail > 1 && Math.hypot(r[0][0], r[0][1]) < 3000; c.b.set(slate ? 'slate' : 'zinc'); c.b.tint(slate ? 1.0 : z); inn.forEach((v, i) => { const n = (i + 1) % r.length, p = r[i], e = r[n], w = inn[n]; c.b.quad(p[0], base + up, -p[1], e[0], base + up, -e[1], w[0], base + h, -w[1], v[0], base + h, -v[1]); });
        c.b.set('zinc'); c.b.tint(z * (R() < 0.16 ? 1.12 : 1), z, z * (0.93 + 0.12 * R())); T.lid(c.b, [inn, ...yards], base + h);
        // the chimney walls between one house and the next
        if (near) { let long = 0, dir = [1, 0]; r.forEach((p, i) => { const e = r[(i + 1) % r.length], L = Math.hypot(e[0] - p[0], e[1] - p[1]); if (L > long) { long = L; dir = [(e[0] - p[0]) / L, (e[1] - p[1]) / L]; } }); let k = 0; inn.forEach((p, i) => { const e = inn[(i + 1) % inn.length], L = Math.hypot(e[0] - p[0], e[1] - p[1]); if (L < 4.5 || k > 7) return; const n = Math.abs(((e[0] - p[0]) * dir[0] + (e[1] - p[1]) * dir[1]) / L) < 0.4 ? 1 : L > 26 ? Math.min(3, Math.floor(L / 16)) : 0; for (let j = 0; j < n; j++) { const f = n > 1 ? (j + 0.5) / n : R.range(0.35, 0.65), t = n > 1 ? Math.PI / 2 : 0, l = R.range(1.2, 2.4), hh = R.range(1.4, 2.7), v = R.range(0.75, 1); k++; const nx = -(e[1] - p[1]) / L, ny = (e[0] - p[0]) / L, o = n > 1 ? l : 0.35; c.b.push(); c.b.move(p[0] + (e[0] - p[0]) * f + nx * o, base + h - 0.5, -(p[1] + (e[1] - p[1]) * f + ny * o)); c.b.turn(Math.atan2(e[1] - p[1], e[0] - p[0]) + t); c.b.set('stucco'); c.b.tint(0.9 * v, 0.82 * v, 0.71 * v); c.b.box(-l, 0, -0.3, l, hh, 0.3, 'y'); c.b.set('brown'); c.b.tint(1.2 * v, 0.62 * v, 0.42 * v); c.b.box(-l + 0.15, hh, -0.11, l - 0.15, hh + 0.4, 0.11, 'y'); c.b.pop(); } }); }
        return;
      }
      c.b.set(A.roof); c.b.tint(0.85 + 0.25 * seed); T.lid(c.b, [r, ...yards], base + h - 0.4);
      const a = Math.abs(ringArea(r)); if (a > 500 && h > 14) { let cx = 0, cy = 0; r.forEach(p => { cx += p[0] / r.length; cy += p[1] / r.length; }); if (inside(cx, cy, [r])) { c.b.push(); c.b.move(cx, base + h, -cy); c.b.turn(edgeAngle(r)); const s = Math.min(9, Math.sqrt(a) * 0.17); c.b.set('concrete'); c.b.tint(0.85); c.b.box(-s, -1, -s * 0.6, s, 3.4, s * 0.6, 'y'); c.b.pop(); } }
    });
    // bridges: a flat deck on piers, from one bank to the other
    bridges.forEach(q => {
      const [w, h0, h1] = q, pts = []; for (let i = 3; i < q.length; i += 2) pts.push([q[i], q[i + 1]]); let L = 0, s = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const b = T.cell(pts[0][0], pts[0][1]).b, hi = f => h0 + (h1 - h0) * f + 4.2 * Math.min(1, Math.sin(f * Math.PI) * 1.8);
      for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], e = pts[i], l = Math.hypot(e[0] - p[0], e[1] - p[1]), n = Math.max(1, Math.round(l / 36)); for (let k = 0; k < n; k++) { const f0 = (s + l * k / n) / L, f1 = (s + l * (k + 1) / n) / L, a = hi(f0), c = hi(f1), d = l / n; b.push(); b.move(p[0] + (e[0] - p[0]) * k / n, 0, -(p[1] + (e[1] - p[1]) * k / n)); b.turn(Math.atan2(e[1] - p[1], e[0] - p[0])); const z = w / 2 + 1; b.set('asphalt'); b.tint(1.1); b.quad(0, a, z, d, c, z, d, c, -z, 0, a, -z); b.set('concrete'); b.tint(0.85); [z, -z].forEach(y => { const o = y > 0 ? 1 : -1; if (o > 0) b.quad(0, a - 1.7, y, d, c - 1.7, y, d, c + 0.9, y, 0, a + 0.9, y); else b.quad(d, c - 1.7, y, 0, a - 1.7, y, 0, a + 0.9, y, d, c + 0.9, y); }); b.quad(0, a - 1.7, -z, d, c - 1.7, -z, d, c - 1.7, z, 0, a - 1.7, z); if (k || i > 1) b.box(-1.2, -4, -z + 0.6, 1.2, a - 1.7, z - 0.6, 'yY'); b.pop(); } s += l; }
    });
  };

  /* ---------- the whole place ---------- */
  EX.buildPlace = function (place, ground, detail, onStep) {
    const T = new EX.Town(place, ground, detail), list = place.buildings;
    if (place.vines) T.vined();   // plants on the walls: vines.js
    list.forEach((B, no) => {
      const f = B.hand && EX.landmarks[B.hand];
      if (f) f(T, B, no); else T.building(B, no);
      if (onStep && no % 60 === 0) onStep(no / list.length);
    });
    (EX.landmarks.extra || []).forEach(f => f(T, place));
    if (place.far) T.beyond(place.far.b, place.far.br || []);
    T.doorways(); T.flights(); if (place.vines) T.vines();
    const cells = [], transfer = [];
    Object.keys(T.cells).forEach(id => {
      const c = T.cells[id], w = c.w.i.length ? c.w.done() : null, s = c.lace ? c.lace.done() : c.raw ? c.raw.done() : EX.joinSolid(c.b); cells.push({ id, far: c.far, walls: w, solid: s });
      [w, s].forEach(o => { if (o) for (const k in o) transfer.push(o[k].buffer); });
    });
    (T.grown || []).forEach(o => { for (const k in o) transfer.push(o[k].buffer); });
    const solid = new Float32Array(T.solidWalls.length * 4); T.solidWalls.forEach((e, i) => solid.set(e.slice(0, 4), i * 4)); transfer.push(solid.buffer);
    // a wall may say from what height to what height it stands ([x0, y0, x1, y1, low, high]): then you can pass under it, or over
    const some = T.solidWalls.some(e => e.length > 4), solidH = some ? new Float32Array(T.solidWalls.length * 2) : null; if (some) T.solidWalls.forEach((e, i) => { solidH[i * 2] = e.length > 4 ? e[4] : -1e5; solidH[i * 2 + 1] = e.length > 5 ? e[5] : 1e5; });
    return { cells, solid, solidH, passages: T.passages, doors: T.doors, lamps: T.lamps || [], decks: T.decks || [], labels: T.labels || [], flags: T.flags || [], jets: T.jets || [], vines: T.grown || [], transfer };
  };
})(typeof self !== 'undefined' ? self : this);
