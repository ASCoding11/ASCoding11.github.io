/*
 * Explore, the Colosseum: its plan, and what everything here is built with (see explore/ in README.md). The building is an oval of
 * eighty bays, all alike: R.at(u, d) finds any spot in it, u bays round from the south entrance (counted the way the Romans numbered
 * the arches, so 20 is the east end, 40 the north side and 60 the west end) and d metres in from the outside face. The measures are the
 * published ones, because the map is a few metres out where the tall wall leans away from the camera. Runs in the Web Worker before
 * the rest of the place's files, which find it as EX.landmarks.ROMA.
 *
 * Metres along the long axis (x) and the short one (y) from the middle of the arena; heights above the old paving outside.
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, P = EX.parts, K = G.ASKit, PI = Math.PI, RAD = PI / 180;
  L.extra = [];
  const R = L.ROMA = {
    A: 94, B: 78, F0: 0.38, F1: 11.4, F3: 34.3, PIT: -6.1,      // half axes; the ground floor, the first floor, the terrace at the top, the floor under the arena
    W1: [0, 2.7], W2: [7.6, 9.7], W3: [14.1, 16.2], RA: [16.2, 29.6], W4: [33, 34.1], RB: [34.1, 49.3], W5: [49.3, 50.3], EDGE: 52.5,      // the rings, from the outside in
    N0: 23.5, N1: 56.5,      // the outer wall still stands between these
    S: [[0.38, 10.5], [10.5, 22.35], [22.35, 33.95], [33.95, 48.5]]      // the storeys
  };
  const clamp = K.clamp, lerp = K.lerp, sstep = K.sstep, noise = K.vnoise;

  /* ---------- where things are ---------- */
  const M = 1440, TAB = [0], E = (a, d) => { const x = R.A * Math.cos(a), y = R.B * Math.sin(a), nx = Math.cos(a) / R.A, ny = Math.sin(a) / R.B, l = Math.hypot(nx, ny); return { x: x - nx / l * d, y: y - ny / l * d, nx: nx / l, ny: ny / l }; };
  for (let i = 1; i <= M; i++) { const a = E(-PI / 2 + (i - 1) / M * 2 * PI, 0), b = E(-PI / 2 + i / M * 2 * PI, 0); TAB.push(TAB[i - 1] + Math.hypot(a.x - b.x, a.y - b.y)); }
  R.angle = u => { u = ((u % 80) + 80) % 80; const s = u / 80 * TAB[M]; let lo = 0, hi = M; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TAB[m] <= s) lo = m; else hi = m; } return -PI / 2 + (lo + (s - TAB[lo]) / (TAB[hi] - TAB[lo])) / M * 2 * PI; };
  const at = R.at = (u, d) => E(R.angle(u), d);
  R.find = (x, y) => { let a = Math.atan2(y * R.A, x * R.B), d = 0; for (let i = 0; i < 6; i++) { const e = E(a, 0), dx = x - e.x, dy = y - e.y; d = -(dx * e.nx + dy * e.ny); const t = dx * -e.ny + dy * e.nx, q = E(a + 0.001, 0), r = Math.hypot(q.x - e.x, q.y - e.y) / 0.001; a += t / Math.max(20, r - d); } let k = (a + PI / 2) / (2 * PI); k -= Math.floor(k); const i = Math.floor(k * M), s = lerp(TAB[i], TAB[Math.min(M, i + 1)], k * M - i); return { u: s / TAB[M] * 80, d }; };
  R.az = (nx, ny) => Math.atan2(nx, ny) / RAD;
  // the frame of a piece of ring from u0 to u1, d metres in: x runs from u0 to u1 (left to right for someone outside), z outwards
  R.ring = (u0, u1, d) => { const a = at(u0, d), b = at(u1, d), l = Math.hypot(b.x - a.x, b.y - a.y); return { x: a.x, y: a.y, L: l, deg: R.az(b.x - a.x, b.y - a.y) + 90 }; };
  R.standRing = (b, u0, u1, d, h) => { const f = R.ring(u0, u1, d); P.stand(b, f.x, f.y, h || 0, f.deg); return f; };
  // the frame of a wall that runs in from the ring at u: x is metres in from d0, z towards the next bay
  R.standRay = (b, u, d0, h) => { const a = at(u, d0); P.stand(b, a.x, a.y, h || 0, R.az(a.nx, a.ny) - 90); return a; };
  R.north = u => u > R.N0 && u < R.N1;
  R.line = (d, n, u0, u1) => { const o = []; u0 = u0 || 0; u1 = u1 === undefined ? 80 : u1; for (let i = 0; i < n; i++) { const p = at(u0 + (u1 - u0) * i / (u1 - u0 >= 80 ? n : n - 1), d); o.push([p.x, p.y]); } return o; };
  // builders for one slice of the building: what is seen from outside, what is under the arches, what is open to the sky
  R.cell = (T, u, id) => { const n = 'amphi_' + id + '_' + Math.floor((((u % 80) + 80) % 80) / 8); return (T.cells[n] || (T.cells[n] = { w: new EX.Walls(), b: new K.Builder(T.detail) })).b; };
  R.solid = (T, u0, d0, u1, d1, lo, hi) => { const a = at(u0, d0), b = at(u1, d1); T.solidWalls.push(lo === undefined ? [a.x, a.y, b.x, b.y] : [a.x, a.y, b.x, b.y, lo, hi]); };

  /* ---------- what it is made of ---------- */
  const paint = (key, r, g, b) => (q, v) => { v = v === undefined ? 1 : v; q.set(key); return q.tint(r * v, g * v, b * v); };
  R.trav = paint('travertine', 1, 0.985, 0.95); R.brick = paint('romanbrick', 0.96, 0.92, 0.88); R.newbrick = paint('romanbrick', 0.92, 0.80, 0.70); R.tufa = paint('tufa', 1, 0.98, 0.95); R.rough = paint('caement', 1, 0.98, 0.94); R.slabs = paint('travpave', 0.92, 0.91, 0.88); R.earth = paint('gravelled', 0.72, 0.66, 0.56); R.iron = paint('iron', 0.5, 0.5, 0.52); R.wood = paint('boards', 0.80, 0.74, 0.66); R.white = paint('marble', 0.70, 0.69, 0.67); R.plain = paint('trim', 0.86, 0.82, 0.75);

  /* ---------- shapes ---------- */
  // the broken top of a wall: steps of brick or block from x0 to x1 that follow f(x), up and down by about `by`
  R.broken = (x0, x1, f, rnd, by, step) => {
    const o = []; let x = x0, h = 0; const rag = Math.min(0.24, by * 0.2);
    while (x < x1 - 0.02) {
      const w = step * (0.35 + 1.15 * rnd()), n = x + w > x1 - step * 0.3 ? x1 : x + w, g = Math.min(f(x), f(n)) + (rnd() - 0.5) * by, s = x === x0 ? 0 : Math.min(0.4, (n - x) * 0.4) * rnd();
      o.push([x + s + (o.length ? 0.01 : 0), g + (rnd() - 0.5) * rag]); if (n - x > 0.7) o.push([lerp(x + s, n, 0.35 + 0.3 * rnd()), g + (rnd() - 0.5) * rag * 2]); o.push([n, g + (rnd() - 0.6) * rag]); x = n; h = g;
    } void h; return o;
  };
  // where a wall has been patched, or has lost its face: rough-edged areas of another stone, a hand's breadth proud. `keep` tells where not
  R.patches = (b, W, y0, y1, n, rnd, keep, keys) => {
    for (let i = 0; i < n; i++) {
      const rx = 0.5 + 1.5 * rnd(), ry = 0.35 + 1.1 * rnd() * rnd(), x = lerp(rx, W - rx, rnd()), y = lerp(y0 + ry, y1 - ry, rnd()), k = (keys || [R.tufa, R.rough, R.newbrick, R.brick, R.trav, R.brick])[rnd() * (keys ? keys.length : 6) | 0], v = k === R.trav ? 0.7 : k === R.brick ? 0.66 + 0.14 * rnd() : 0.86 + 0.16 * rnd(); if (rx * 2 > W || keep && keep(x, y, rx, ry)) { rnd(); continue; }
      const m = 11, q = []; for (let a = 0; a < m; a++) { const t = a / m * 2 * PI, sq = 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))), f = lerp(1, sq, 0.55) * (0.72 + 0.36 * rnd()); q.push([x + Math.max(-rx, Math.min(rx, Math.cos(t) * rx * f)), y + Math.max(-ry, Math.min(ry, Math.sin(t) * ry * f))]); } k(b, v); b.extrude(q, [], 0, 0.035 + 0.03 * rnd(), {});
    }
  };
  // a wall along x from 0 to len, t thick (z from -t to 0): `top` is its broken edge from left to right, `holes` the arches through it.
  // An arch that starts at the wall's foot is cut out of the outline instead of being a hole in it
  R.wall = (b, len, foot, top, t, arches, o) => {
    o = o || {}; const seg = b.detail > 1 ? 9 : b.detail ? 7 : 5, holes = [], low = []; (arches || []).forEach(a => { const c = K.Arch(Object.assign({ type: 'two', k: 0.5 }, a)); if (a.y === undefined || a.y <= foot + 0.01) low.push([a, c]); else holes.push(c.outline(seg).map(p => [p[0] + a.x, p[1] + a.y])); }); low.sort((p, q) => p[0].x - q[0].x);
    const out = [[0, foot]]; low.forEach(([a, c]) => { out.push([a.x - a.w / 2, foot]); c.head(seg).reverse().forEach(p => out.push([p[0] + a.x, p[1] + foot])); out.push([a.x + a.w / 2, foot]); }); out.push([len, foot]); top.slice().reverse().forEach(p => out.push(p));
    b.extrude(out, holes, -t, 0, { back: o.back !== false && !o.inner, front: o.front !== false, holeTint: o.dim || 0.72 }); if (o.inner) { b.push(); o.inner(b); b.extrude(out, holes, -t, -t + 0.02, { back: true, front: false, sides: false, holes: false }); b.pop(); }
  };
  // a lump of old walling from its outline on the map (with holes): sides up to a top that has crumbled, rough concrete inside. o: { lo, hi: where it stops people, wear }
  R.mass = (T, b, rings, y0, top, rnd, key, v, o) => {
    o = o || {}; const wr = o.wear === undefined ? 1 : o.wear; rings.forEach(r => { const A = P.along(r.concat([r[0]]), 3.2), tops = A.map((p, i) => i === 0 || i === A.length - 1 ? top : top - (K.vnoise(p.x * 0.45, p.y * 0.45) > 0.62 ? 0.9 : 0.25) * wr * rnd()); key(b, v); for (let i = 1; i < A.length; i++) { const p = A[i - 1], q = A[i]; b.quad(p.x, y0, -p.y, q.x, y0, -q.y, q.x, tops[i], -q.y, p.x, tops[i - 1], -p.y); } r.forEach((p, i) => { const q = r[(i + 1) % r.length]; T.solidWalls.push(o.hi === undefined ? [p[0], p[1], q[0], q[1]] : [p[0], p[1], q[0], q[1], o.lo, o.hi]); }); });
    R.rough(b, 0.9); b.push(); b.move(0, top - 0.28 * wr, 0); b.pitch(-PI / 2); b.extrude(rings[0], rings.slice(1), -0.1, 0, { sides: false, holes: false }); b.pop();
  };
  // a barrel vault over a ring corridor between d0 and d1, from bay edge u0 to u1: it springs at y0 and is r high
  R.vault = (b, u0, u1, d0, d1, y0, r, n, dark) => {
    const c = [b.cr, b.cg, b.cb], q = [at(u0, d0), at(u0, d1), at(u1, d0), at(u1, d1)], pt = (e, f) => { const a = -Math.cos(f * PI) * 0.5 + 0.5, p = q[e * 2], s = q[e * 2 + 1]; return [lerp(p.x, s.x, a), y0 + r * Math.sin(f * PI), -lerp(p.y, s.y, a)]; };
    for (let i = 0; i < n; i++) { const A = pt(0, i / n), B = pt(0, (i + 1) / n), C = pt(1, (i + 1) / n), D = pt(1, i / n); if (dark) { const m = 1 - dark * Math.sin((i + 0.5) / n * PI); b.cr = c[0] * m; b.cg = c[1] * m; b.cb = c[2] * m; } b.quad(...A, ...B, ...C, ...D); } [b.cr, b.cg, b.cb] = c;
  };
  // a flat floor or roof over the ring from d0 to d1 between u0 and u1; down: seen from below
  R.floor = (b, u0, u1, d0, d1, h, down) => { const a = at(u0, d0), c = at(u1, d0), e = at(u1, d1), f = at(u0, d1); if (down) b.quad(a.x, h, -a.y, f.x, h, -f.y, e.x, h, -e.y, c.x, h, -c.y); else b.quad(a.x, h, -a.y, c.x, h, -c.y, e.x, h, -e.y, f.x, h, -f.y); };
  // half a column against a wall (its axis on z = 0), from y0 to y1
  R.half = (b, r, y0, y1, order) => {
    const n = b.detail > 1 ? 10 : 6, base = order === 'pilaster' ? 0 : r * 0.72, cap = r * (order === 'corinth' ? 2.1 : order === 'ionic' ? 0.95 : 0.85), top = r * 0.86, H = y1 - cap, s = 1 / b.size, turn = [];
    const lathe = prof => { for (let i = 0; i < n; i++) { const a0 = -PI / 2 + i / n * PI, a1 = -PI / 2 + (i + 1) / n * PI, s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1); let v = 0; for (let j = 1; j < prof.length; j++) { const [r0, h0] = prof[j - 1], [r1, h1] = prof[j], dl = Math.hypot(r1 - r0, h1 - h0) || 1, ny = -(r1 - r0) / dl, nr = (h1 - h0) / dl, q = (rr, h, sn, cs, a, vv) => b.vert(rr * sn, h, rr * cs, sn * nr, ny, cs * nr, a * r * s, vv * s); q(r0, h0, s0, c0, a0, h0); q(r0, h0, s1, c1, a1, h0); q(r1, h1, s1, c1, a1, h1); q(r0, h0, s0, c0, a0, h0); q(r1, h1, s1, c1, a1, h1); q(r1, h1, s0, c0, a0, h1); v += dl; } } };
    b.box(-r * 1.38, y0, 0, r * 1.38, y0 + base * 0.45, r * 1.38, 'zy'); lathe([[r * 1.30, y0 + base * 0.45], [r * 1.36, y0 + base * 0.65], [r * 1.24, y0 + base * 0.82], [r * 1.04, y0 + base], [r, y0 + base + 0.02], [r * 0.985, lerp(y0, H, 0.4)], [r * 0.94, lerp(y0, H, 0.72)], [top, H]]);
    if (order === 'corinth') { lathe([[top, H], [top * 1.12, H + 0.03], [top * 0.98, H + 0.08], [top * 1.06, H + cap * 0.30], [top * 1.18, H + cap * 0.42], [top * 1.04, H + cap * 0.44], [top * 1.16, H + cap * 0.66], [top * 1.36, H + cap * 0.80], [top * 1.18, H + cap * 0.82]]); b.box(-r * 1.32, H + cap * 0.84, 0, r * 1.32, y1, r * 1.32, 'z'); }
    else if (order === 'ionic') { lathe([[top, H], [top * 1.12, H + 0.05], [top * 1.18, H + cap * 0.35], [top * 1.02, H + cap * 0.36]]); b.box(-r * 1.36, H + cap * 0.38, 0, r * 1.36, H + cap * 0.78, r * 1.02, 'z'); for (const k of [-1, 1]) b.box(k * r * 1.12 - r * 0.30, H + cap * 0.05, 0, k * r * 1.12 + r * 0.30, H + cap * 0.62, r * 1.08, 'z'); b.box(-r * 1.28, H + cap * 0.78, 0, r * 1.28, y1, r * 1.22, 'z'); }
    else { lathe([[top, H], [top * 1.1, H + 0.04], [top, H + 0.09], [top * 1.02, H + cap * 0.45], [r * 1.20, H + cap * 0.68]]); b.box(-r * 1.3, H + cap * 0.68, 0, r * 1.3, y1, r * 1.3, 'z'); }
  };
  // the stones round an arch's head, each a little different, w broad and z proud, with a raised rim
  R.voussoirs = (b, x, y, w, h, wd, z, rnd) => {
    const n = b.detail > 1 ? 15 : b.detail ? 11 : 7, r = w / 2, sp = y + h - r, c = [b.cr, b.cg, b.cb]; for (let i = 0; i < n; i++) { const a0 = i / n * PI, a1 = (i + 1) / n * PI, v = 0.86 + 0.2 * rnd(), q = z * (0.7 + 0.6 * rnd()), g = 0.012; b.cr = Math.min(255, c[0] * v); b.cg = Math.min(255, c[1] * v); b.cb = Math.min(255, c[2] * v); const p = (R_, a) => [x + Math.cos(a) * R_, sp + Math.sin(a) * R_], e = g / (r + wd), A = p(r, a0 + e), B = p(r + wd, a0 + e), C = p(r + wd, a1 - e), D = p(r, a1 - e), k = wd * 0.72, B1 = p(r + k, a0 + e), C1 = p(r + k, a1 - e), z2 = q + 0.07;
      b.quad(...A, q, ...B1, q, ...C1, q, ...D, q); b.quad(...B1, z2, ...B, z2, ...C, z2, ...C1, z2); b.quad(...B1, q, ...B1, z2, ...C1, z2, ...C1, q); b.quad(...B, z2, ...B, 0, ...C, 0, ...C, z2); b.quad(...D, 0, ...A, 0, ...A, q, ...D, q); if (b.detail > 1) { b.quad(...A, 0, ...B, 0, ...B, q, ...A, q); b.quad(...C, 0, ...D, 0, ...D, q, ...C, q); } } [b.cr, b.cg, b.cb] = c;
    // the blocks the arch springs from
    for (const k of [-1, 1]) { b.box(x + (k > 0 ? r - 0.02 : -r - wd - 0.25), sp - 0.36, 0, x + (k > 0 ? r + wd + 0.25 : -r + 0.02), sp - 0.10, z + 0.02, 'z'); b.box(x + (k > 0 ? r - 0.05 : -r - wd - 0.32), sp - 0.10, 0, x + (k > 0 ? r + wd + 0.32 : -r + 0.05), sp, z + 0.09, 'z'); }
  };
  // a railing along points on the map at height h: posts, a rail and thin bars, and a line nobody walks through
  R.rail = (T, pts, h, o) => {
    o = o || {}; const H = o.h || 1.1, A = P.along(pts, o.gap || 1.9), n = A.length; let b = null; A.forEach((p, i) => { b = o.b || T.cell(p.x, p.y).b; R.iron(b); const g = typeof h === 'function' ? h(p) : h; p.g = g; b.box(p.x - 0.025, g, -p.y - 0.025, p.x + 0.025, g + H, -p.y + 0.025, 'y'); if (!i) return; const q = A[i - 1], bar = (y, w) => { b.push(); b.move(q.x, q.g + y, -q.y); b.turn(Math.atan2(p.y - q.y, p.x - q.x)); const l = Math.hypot(p.x - q.x, p.y - q.y), dh = g - q.g; if (Math.abs(dh) > 0.01) b.roll(Math.atan2(dh, l)); b.box(0, -w / 2, -w / 2, Math.hypot(l, dh), w / 2, w / 2, 'xX'); b.pop(); }; bar(H, 0.055); if (T.detail) for (const y of [0.25, 0.46, 0.67, 0.88]) bar(y * H / 1.1, 0.016); T.solidWalls.push([q.x, q.y, p.x, p.y, Math.min(g, q.g) - 0.6, Math.max(g, q.g) + 1.0]); });
  };
})(typeof self !== 'undefined' ? self : this);
