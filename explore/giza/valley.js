/*
 * Explore, Giza: the Great Sphinx in its pit, the temples below it and beside the pyramids, the causeway between them, the boat
 * pits (see explore/ in README.md). Runs in the Web Worker after stones.js; the Sphinx itself is sculpted beforehand (sculpt_gi.py).
 *
 * Metres east (x) and north (y) of the middle of the Great Pyramid, heights above its foot.
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, P = EX.parts, K = G.ASKit, X = L.extra, GZ = L.GIZA, noise = GZ.noise, clamp = K.clamp, PI = Math.PI;
  const lerp = (t, v) => { let i = 1; while (i < t.length - 1 && t[i][0] < v) i++; const [a, u] = t[i - 1], [b, w] = t[i]; return u + (w - u) * clamp((v - a) / (b - a), 0, 1); };
  // big limestone blocks, long in the weather: how a course of them is coloured
  const old = (a, c) => R => { const v = a + 0.06 + c * 0.75 * R(), g = R(); return [(0.93 - 0.10 * g) * v, (0.83 - 0.05 * g) * v, (0.70 + 0.02 * g) * v]; };

  /* ---------- the Sphinx ---------- */
  const SX = GZ.SPHINX = { x: 364, y: -432.5, h: -40 };
  X.push(T => {
    const M = EX.meshes || {}, b = (T.cells['front:sphinx'] ? T.cells['front:sphinx'] : T.cell(SX.x - 40, SX.y)).b; for (const n of ['body', 'head']) if (M[n] && !M[n].big) { M[n].s *= 10; M[n].big = 1; }
    P.stand(b, SX.x, SX.y, SX.h, 90);
    // the lower parts were boxed in with small blocks, again and again, from the pharaohs' time to ours; above them is bare rock
    const LINE = [[-74, 6.2], [-68, 5.5], [-62, 6.2], [-56, 5.0], [-49, 4.2], [-40, 3.8], [-30, 4.0], [-24, 4.6], [-19, 5.2], [-15, 3.6], [-12, 3.0], [-10, 9], [1, 9]], line = (x, z) => lerp(LINE, z) + noise(z * 0.22, x > 0 ? 4 : 9) * 1.1, laid = (x, y, z) => y < line(x, z);
    const rock = (x, y, z) => { const v = 0.78 + noise(z * 0.16, y * 0.5 + x * 0.1) * 0.34 + noise(z * 0.6, y * 1.3) * 0.16, s = 0.5 + noise(y * 0.9 + noise(z * 0.05, 2) * 2, 7); return [v * (0.98 + 0.04 * s), v * (0.86 + 0.04 * s), v * (0.72 - 0.02 * s)]; }, block = (x, y, z) => { const v = 0.80 + noise(z * 0.12, y * 0.3 + 5) * 0.30 + noise(z * 0.9, y * 1.7) * 0.12; return [v, v * 0.91, v * 0.78]; };
    const flat = (nx, ny, nz) => Math.abs(ny) > Math.abs(nx) && Math.abs(ny) > Math.abs(nz); P.mesh(b, 'body', 'strata', (x, y, z, nx, ny, nz) => laid(x, y, z) || flat(nx, ny, nz), rock); P.mesh(b, 'body', 'bedrock', (x, y, z, nx, ny, nz) => laid(x, y, z) || !flat(nx, ny, nz), (x, y, z) => rock(x, y, z).map((v, i) => v * [0.90, 0.93, 0.98][i])); P.mesh(b, 'body', 'mason', (x, y, z) => !laid(x, y, z), block);
    const skin = (x, y, z) => { const v = 0.68 + noise(x * 0.35 + 9, y * 0.4) * 0.26 + noise(x * 1.3, y * 1.1 + z) * 0.14 + 0.05 * K.sstep(11.5, 14, y); return [v * 0.96, v * 0.868, v * 0.755]; };
    P.mesh(b, 'head', 'strata', (x, y) => y > 11.3 + noise(x * 0.4, 3), rock); P.mesh(b, 'head', 'casing', (x, y) => y <= 11.3 + noise(x * 0.4, 3), skin);
    // between the paws: a pharaoh's story of a dream, on a slab of granite taken from a temple door
    b.push(); b.move(0, 0, -10.9); const st = [0.62, 0.575, 0.56]; b.set('redgranite'); b.tint(...st); const O = [[-1.09, 0.35], [1.09, 0.35], [1.09, 3.1]]; for (let i = 1; i < 12; i++) { const a = i / 12 * PI; O.push([1.09 * Math.cos(a), 3.1 + 0.78 * Math.sin(a)]); } O.push([-1.09, 3.1]); b.extrude(O, [], -0.35, 0.35, { back: true });
    b.set('mason'); b.tint(0.82, 0.75, 0.64); b.box(-1.9, 0, -0.9, 1.9, 0.38, 0.9, 'y'); b.box(-1.9, 0, 3.4, -1.45, 1.0, 5.2, ''); b.box(1.45, 0, 3.4, 1.9, 1.0, 5.2, ''); b.box(-0.55, 0, 2.6, 0.55, 0.65, 3.5, '');
    if (T.detail > 0) { // two sphinxes back to back under a winged sun, and fourteen lines of picture writing below them
      const z = 0.353, cut = [0.40, 0.355, 0.335], sh = (pts, m, ox, oy, k) => { const q = pts.map(p => [ox + m * p[0] * k, oy + p[1] * k]); if (m < 0) q.reverse(); b.push(); b.move(0, 0, z + 0.003); b.extrude(q, [], -0.002, 0, { sides: false }); b.pop(); }; b.set('redgranite'); b.tint(...cut); const S = [[0.02, 0], [0.86, 0], [0.90, 0.07], [0.62, 0.09], [0.60, 0.20], [0.66, 0.24], [0.66, 0.36], [0.58, 0.42], [0.49, 0.38], [0.46, 0.26], [0.30, 0.22], [0.08, 0.22], [0.0, 0.12]]; for (const m of [-1, 1]) sh(S, m, m * 0.06, 2.98, 0.98); sh([[-0.62, 0], [-0.1, -0.06], [0, -0.09], [0.1, -0.06], [0.62, 0], [0.5, 0.07], [0.1, 0.07], [0, 0.10], [-0.1, 0.07], [-0.5, 0.07]], 1, 0, 3.58, 1);
      const R = K.RNG(14); for (let i = 0; i < 14; i++) { const y = 2.80 - i * 0.165; b.box(-0.98, y - 0.004, z - 0.01, 0.98, y + 0.004, z + 0.001, ''); if (i > 11) continue; for (let x = -0.95; x < 0.9;) { const w = 0.03 + R() * 0.06, h = 0.05 + R() * 0.08, k = R(), y0 = y - 0.03 - h - R() * 0.02; if (k < 0.3) b.box(x, y0, z - 0.01, x + w, y0 + 0.022, z + 0.001, ''); else if (k < 0.55) b.box(x, y0, z - 0.01, x + 0.022, y0 + h, z + 0.001, ''); else if (k < 0.8) sh([[0, 0], [w, 0], [w * 0.8, h * 0.6], [w * 0.4, h], [w * 0.2, h * 0.5]], 1, x, y0, 1); else { b.box(x, y0, z - 0.01, x + w, y0 + 0.02, z + 0.001, ''); b.box(x, y0 + 0.04, z - 0.01, x + w, y0 + 0.06, z + 0.001, ''); } x += w + 0.025; } } }
    b.pop(); b.pop();
    const F = P.frame(SX.x, SX.y, 90); P.block(T, F, [[-6.4, 0.6], [-2.0, 0.6], [-2.0, -11.6], [2.0, -11.6], [2.0, 0.6], [6.4, 0.6], [6.4, -20], [7.0, -42.5], [9.4, -42.8], [9.8, -66], [7.5, -73], [-6, -74.6], [-10.6, -70], [-10.6, -60], [-9.4, -42.8], [-7.0, -42.5], [-6.4, -20]]);
    // the rock it was carved out of still stands round it on three sides
    GZ.cliff(T, [[438, -404.9], [404, -404.7], [371, -404.2], [330, -405.6], [284.2, -409.7], [282.0, -449.6], [330, -462.6], [370.6, -467.0], [366.6, -471.2]], { id: 'rock:s', top: (x, y) => T.ground(x, y) + 0.04, foot: x => x > 371.6 ? -42 : -40, tone: [0.90, 0.80, 0.67], deep: 0.8, back: 3.2, high: 9 });
  });

  /* ---------- the temple in front of it, never finished ---------- */
  X.push(T => {
    const f = -42, base = () => f, h = (lo, up, k) => s => lo + up * clamp(0.5 + noise(s * 0.12, k) * 1.5 + noise(s * 0.4, k + 5) * 0.6, 0, 1), W = (pts, w, hh, o) => GZ.wallOf(T, pts, Object.assign({ id: 'st:' + (pts[0][1] > -434 ? 'n' : 's'), key: 'strata', w, h: hh, base, len: 3.1, course: 1.45, e: 0.2, tone: old(0.72, 0.3), gone: 0.3, seed: Math.round(pts[0][0] * 3 - pts[0][1]) }, o));
    W([[375.5, -459], [375.5, -434]], 4.2, h(4.4, 2.6, 1)); W([[375.5, -434], [375.5, -411]], 4.2, h(4.4, 2.6, 2)); W([[377, -409.5], [421, -409.5]], 3.6, h(3.0, 3.0, 3)); W([[377, -460.5], [421, -460.5]], 3.6, h(3.2, 3.2, 4));
    W([[420.5, -458], [420.5, -453.4]], 3.8, h(3.4, 2.4, 5)); W([[420.5, -449.6], [420.5, -434]], 3.8, h(3.0, 2.6, 6)); W([[420.5, -434], [420.5, -420.2]], 3.8, h(3.0, 2.6, 7)); W([[420.5, -416.4], [420.5, -411]], 3.8, h(3.2, 2.6, 8));
    W([[385.5, -450], [385.5, -437.5]], 3.0, h(2.6, 2.8, 9)); W([[385.5, -431.5], [385.5, -419]], 3.0, h(2.6, 2.8, 10)); W([[387.5, -418.6], [410, -418.6]], 2.8, h(2.0, 3.0, 11)); W([[387.5, -450.6], [410, -450.6]], 2.8, h(2.0, 3.0, 12)); W([[411, -449], [411, -437.4]], 3.0, h(2.2, 2.8, 13)); W([[411, -431.8], [411, -420]], 3.0, h(2.2, 2.8, 14));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = 391 + i * 4.1, y = -434.6 + s * 9.2; GZ.wallOf(T, [[x - 0.6, y], [x + 0.6, y]], { id: 'st:c', key: 'strata', w: 2.3, h: h(1.0, 2.6, i * 3 + s), base, len: 2.6, course: 1.1, e: 0.16, tone: old(0.74, 0.28), seed: 90 + i * 2 + s }); }
  });

  /* ---------- Khafre's valley temple: limestone outside, polished red granite within ---------- */
  X.push(T => {
    const R = K.RNG(55), M = GZ.mason(T, 'vt:', null, R), f = -42, TOP = { n: -32.0, s: -31.4, e: -33.3 }, gran = r => { const v = 0.62 + 0.22 * r(); return [v, 0.94 * v, 0.91 * v]; }, lime = r => { const v = 0.74 + 0.20 * r(); return [0.96 * v, 0.86 * v, 0.72 * v]; };
    const N = [[367.5, -482], [393.8, -482], [393.8, -481.7], [401.2, -481.7], [401.2, -493.5], [404.5, -493.5], [404.5, -479], [407.5, -479], [407.5, -480.2], [416.6, -480.2], [416.6, -470], [367.5, -470]], S = [[416.6, -508.8], [407.5, -508.8], [407.5, -510], [404.5, -510], [404.5, -495.5], [401.2, -495.5], [401.2, -507.3], [393.8, -507.3], [393.8, -499], [376.4, -499], [376.4, -490], [393.8, -490], [393.8, -484], [367.5, -484], [367.5, -518.5], [416.6, -518.5]], E = [[407.5, -482.2], [407.5, -506.8], [416.6, -506.8], [416.6, -482.2]];
    const outer = (p, q) => ['x', 'y'].some((_, a) => p[a] === q[a] && [[367.5, 416.6], [-518.5, -470]][a].includes(p[a]));
    [['n', N], ['s', S], ['e', E]].forEach(([id, r]) => {
      const top = TOP[id], b = T.cell(id === 'n' ? 392 : 393, id === 'n' ? -474 : -510).b; b.set('bedrock'); b.tint(0.86, 0.80, 0.72); P.lid(b, r, top); T.decks.push({ p: [r], h: top }); r.forEach((p, i) => { const q = r[(i + 1) % r.length], U = [p[0] - q[0], p[1] - q[1], 0], l = Math.hypot(...U); if (l < 0.35) { M.patch('in', [q[0], q[1], f], U, [0, 0, top - f], 'redgranite', [0.6, 0.56, 0.54]); T.solidWalls.push([...p, ...q, -99, top + 0.4]); return; }
        const n = [-U[1] / l, U[0] / l]; T.solidWalls.push([...p, ...q, -99, top + 0.4]); if (outer(p, q)) { // the outside: huge blocks, their granite skin long gone
          const ux = -U[0] / l, uy = -U[1] / l; GZ.wallOf(T, [[p[0] + n[0] * -0.9, p[1] + n[1] * -0.9].map((v, a) => v), [q[0] + n[0] * -0.9, q[1] + n[1] * -0.9]], { id: 'vt:o' + id, key: 'strata', w: 2.2, h: s => top - f + 0.5 + noise(s * 0.2, i) * 1.8, base: () => f, len: 3.6, course: 1.6, e: 0.17, tone: old(0.70, 0.3), seed: i * 7 + top, open: true }); }
        else { const rg = Math.max(2, Math.round(4.4 / 1.45)); M.wall('in', [q[0], q[1], f], U, [0, 0, 4.4], Array(rg).fill(1), 2.3, 'redgranite', gran, { rough: 0.02 }); M.wall('in', [q[0], q[1], f + 4.4], U, [0, 0, top - f - 4.4], [1, 1, 1, 1], 2.2, 'strata', lime, { rough: 0.16 }); } });
      for (let i = 0; i < 30; i++) { const a = R(), x = 369 + a * 46, y = id === 'n' ? -478 + R() * 7 : id === 's' ? -517 + R() * 8 : -505 + R() * 21; if (!EX.inside(x, y, [r]) || EX.edgeDist(x, y, [r]) < 1.4) continue; const s = 0.9 + R() * 1.4; GZ.block(M.raw('top'), 'strata', x, y, (R() < 0.5 ? 0 : PI / 2) + R() * 0.1, top - 0.2, top + 0.5 + R() * 1.3, s * 1.7, s, 0.14, old(0.72, 0.3)(R), R); }
    });
    // floors of white alabaster, worn by five thousand years of feet
    [[367.5, 393.8, -484, -482, 1], [393.8, 401.2, -507.3, -481.7], [376.4, 393.8, -499, -490], [401.2, 404.5, -495.5, -493.5], [404.5, 407.5, -510, -479], [407.5, 418.6, -482.2, -480.2], [407.5, 418.6, -508.8, -506.8]].forEach(([a, c, d, e, up]) => { if (up) { const n = 14; for (let i = 0; i < n; i++) { const x0 = 368.2 + (393 - 368.2) * i / n, x1 = 368.2 + (393 - 368.2) * (i + 1) / n, h = x => -35.6 + (x - 368.2) / 24.8 * -6.36, v = 0.86 + 0.14 * R(); M.slab('fl', [x0, d, h(x0)], [x1 - x0, 0, h(x1) - h(x0)], [0, e - d, 0], 'casing', [v, v * 0.98, v * 0.94], [R() * 4, R() * 4]); } P.deck(T, 367.2, -483, 90, -1, 1, 0, 25.8, -35.55, -41.96); return; } for (let x = a; x < c - 0.01;) { const w = Math.min(c - x, 1.3 + R() * 1.2); for (let y = d; y < e - 0.01;) { const l = Math.min(e - y, 1.2 + R() * 1.6), v = 0.84 + 0.16 * R(); M.slab('fl', [x + 0.006, y + 0.006, f + 0.03 + R() * 0.012], [w - 0.012, 0, 0], [0, l - 0.012, 0], 'casing', [v, v * 0.98, v * 0.94], [R() * 4, R() * 4]); y += l; } x += w; } });
    // sixteen pillars, each a single stone, and the beams they still carry
    const pil = (x, y) => { const v = 0.70 + 0.16 * R(), b = T.cell(x, y).b; b.set('redgranite'); b.tint(v, v * 0.95, v * 0.92); b.push(); b.move(x, f, -y); b.box(-0.53, 0, -0.53, 0.53, 4.15, 0.53, 'y'); b.pop(); const q = [[-0.53, -0.53], [0.53, -0.53], [0.53, 0.53], [-0.53, 0.53]]; q.forEach((p, i) => { const r = q[(i + 1) % 4]; T.solidWalls.push([x + p[0], y + p[1], x + r[0], y + r[1]]); }); }, beam = (x0, y0, x1, y1) => { const v = 0.66 + 0.18 * R(), b = T.cell(x0, y0).b; b.set('redgranite'); b.tint(v, v * 0.95, v * 0.92); b.box(Math.min(x0, x1) - 0.5, f + 4.16, -Math.max(y0, y1) - 0.5, Math.max(x0, x1) + 0.5, f + 5.1, -Math.min(y0, y1) + 0.5); };
    const ty = [-505, -500.8, -496.6, -492.4, -488.2, -484]; ty.forEach((y, i) => { pil(397.5, y); if (i && i !== 4) beam(397.5, ty[i - 1] + 0.52, 397.5, y - 0.52); }); for (const y of [-497, -492]) [379.2, 382.6, 386, 389.4, 392.8].forEach((x, i, a) => { pil(x, y); if (i && !(i === 2 && y < -495)) beam(a[i - 1] + 0.52, y, x - 0.52, y); }); beam(392.8, -492, 397.0, -492);
    // the two doors in the front, a huge lintel over each
    for (const y of [-481.2, -507.8]) { const b = T.cell(416, y).b; b.set('redgranite'); b.tint(0.68, 0.64, 0.62); b.box(414.4, f + 5.2, -y - 2.2, 417.5, f + 6.9, -y + 2.2); for (const s of [-1, 1]) b.box(415.2, f, -y + s * 1.55 - 0.55, 417.6, f + 5.2, -y + s * 1.55 + 0.55, ''); }
  });

  /* ---------- the causeway up to Khafre's pyramid, and the temple at its upper end ---------- */
  const WAY = [[-107, -364, 9.6], [-60, -376, 4.4], [0, -389.5, -5.0], [60, -403.5, -10.6], [120, -417.5, -16.2], [180, -431.5, -21.4], [240, -445.5, -26.4], [300, -460, -31.0], [352, -472.5, -34.2], [368, -480.5, -35.5]];
  X.push(T => {
    const A = P.along(WAY.map(p => [p[0], p[1]]), 7), up = (x, y) => Math.max(T.ground(x, y), T.ground(x + 1, y + 2.4), T.ground(x - 1, y - 2.4)) + 0.05, R = K.RNG(3); P.ribbon(T, A.map(p => [p.x + p.nx * 2.5, p.y + p.ny * 2.5]), A.map(p => [p.x - p.nx * 2.5, p.y - p.ny * 2.5]), up, b => { const v = 0.88 + R() * 0.12; b.set('flagstone'); b.tint(v, v * 0.95, v * 0.87); });
    for (const s of [-1, 1]) for (let i = 0; i < A.length - 5; i += 4) { if (R() < 0.25) continue; const q = A.slice(i, i + 5).map(p => [p.x + p.nx * s * 3.3, p.y + p.ny * s * 3.3]); GZ.wallOf(T, [q[0], q[2], q[4]], { id: 'cw:' + (i >> 4), key: 'strata', w: 1.1, h: t => 0.35 + 1.1 * clamp(0.5 + noise(t * 0.12 + i, s) * 1.6, 0, 1), base: (x, y) => T.ground(x, y), len: 1.9, course: 0.7, e: 0.14, tone: old(0.72, 0.28), seed: i * 3 + s, gone: 0.3 }); }
    const base = (x, y) => T.ground(x, y), h = (lo, hi, k) => s => lo + hi * clamp(0.5 + noise(s * 0.10, k) * 1.7 + noise(s * 0.42, k + 5) * 0.7, 0, 1), W = (pts, w, hh, k, o) => GZ.wallOf(T, pts, Object.assign({ id: 'kt:' + (pts[0][0] < -160 ? 'w' : 'e'), key: 'strata', w, h: hh, base, len: 3.3, course: 1.35, e: 0.2, tone: old(0.72, 0.3), gone: 0.35, seed: k * 17 + 3 }, o));
    W([[-110.5, -375], [-110.5, -367]], 4.4, h(3, 4.5, 1), 1); W([[-110.5, -361], [-110.5, -334]], 4.4, h(2.4, 4, 2), 2); W([[-113, -376], [-160, -376]], 3.4, h(1.6, 4, 3), 3); W([[-162, -376], [-214, -376]], 3.2, h(1.0, 3, 4), 4); W([[-113, -332.5], [-160, -332.5]], 3.4, h(1.4, 3.6, 5), 5); W([[-162, -332.5], [-214, -332.5]], 3.0, h(0.8, 2.6, 6), 6); W([[-215, -334], [-215, -374]], 3.0, h(1.0, 2.4, 7), 7);
    W([[-124, -334.5], [-124, -350]], 6.5, h(3.4, 5, 8), 8); W([[-124, -358], [-124, -373]], 6.0, h(3.2, 4.4, 9), 9); W([[-140, -335], [-140, -349]], 3.2, h(1.8, 4, 10), 10); W([[-140, -359], [-140, -374]], 3.2, h(1.8, 4, 11), 11); W([[-128, -345.5], [-138, -345.5]], 2.6, h(1.4, 3, 12), 12, { len: 2.4 }); W([[-128, -363.5], [-138, -363.5]], 2.6, h(1.4, 3, 13), 13, { len: 2.4 });
    for (let i = 0; i < 6; i++) W([[-184, -336.5 - i * 7.2], [-193, -336.5 - i * 7.2]], 2.4, h(0.9, 2.2, 14 + i), 14 + i, { len: 2.3 }); W([[-198, -338], [-198, -371]], 2.6, h(0.8, 2.6, 21), 21); W([[-150, -340], [-176, -340]], 1.8, h(0.4, 1.2, 22), 22); W([[-150, -369], [-176, -369]], 1.8, h(0.4, 1.2, 23), 23);
  });

  /* ---------- Menkaure's temples ---------- */
  X.push(T => {
    const base = (x, y) => T.ground(x, y), h = (lo, hi, k) => s => lo + hi * clamp(0.5 + noise(s * 0.11, k) * 1.7 + noise(s * 0.4, k + 5) * 0.7, 0, 1), W = (pts, w, hh, k, o) => GZ.wallOf(T, pts, Object.assign({ id: 'mt:' + (pts[0][1] < -742 ? 's' : 'n'), key: 'strata', w, h: hh, base, len: 3.2, course: 1.5, e: 0.2, tone: old(0.72, 0.3), gone: 0.3, seed: k * 13 + 1 }, o));
    W([[-477, -719], [-477, -738]], 3.6, h(3.2, 3.2, 1), 1); W([[-477, -745], [-477, -765]], 3.6, h(3.0, 3.4, 2), 2); W([[-479, -717.5], [-518, -717.5]], 3.4, h(3.0, 3.6, 3), 3); W([[-479, -766], [-518, -766]], 3.4, h(3.2, 3.4, 4), 4); W([[-503, -720], [-503, -737]], 3.4, h(3.8, 3.4, 5), 5); W([[-503, -746], [-503, -764]], 3.4, h(3.8, 3.4, 6), 6); W([[-505, -736], [-519, -736]], 2.8, h(3.4, 3.2, 7), 7); W([[-505, -747], [-519, -747]], 2.8, h(3.4, 3.2, 8), 8); W([[-512, -720], [-512, -733]], 2.4, h(2.0, 3, 9), 9);
    const low = (pts, k) => GZ.wallOf(T, pts, { id: 'mv', key: 'mason', w: 1.7, h: h(0.3, 1.2, k), base, len: 2.2, course: 0.5, e: 0.10, tone: r => { const v = 0.62 + 0.2 * r(); return [v, v * 0.88, v * 0.72]; }, seed: k }); low([[182, -767], [234, -767]], 31); low([[234, -765], [234, -746]], 32); low([[234, -738], [234, -718]], 33); low([[232, -717], [184, -717]], 34); low([[182, -719], [182, -765]], 35); low([[194, -755], [222, -755]], 36); low([[194, -729], [222, -729]], 37); low([[194, -731], [194, -753]], 38);
    // Queen Khentkaus's tomb: a cube of living rock with a house of stone on top
    const top = -21.5, b = T.cell(121, -644).b, ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], roof = (r, z) => { P.lid(b, r, z); T.decks.push({ p: [r], h: z }); };
    GZ.cliff(T, [[98, -621.5], [144, -621.5], [144, -667], [98, -667], [98, -621.5]], { id: 'rock:q', top: () => top, foot: (x, y) => T.ground(x, y), tone: [0.88, 0.78, 0.65], deep: 0.7, back: 4, high: 12, sand: true, solid: [-99, top + 0.4] });
    b.set('bedrock'); b.tint(0.80, 0.74, 0.66); P.lid(b, ring(101, -664, 141, -624.5), top); T.decks.push({ p: [ring(98, -667, 144, -621.5)], h: top });
    const up = (pts, k) => GZ.wallOf(T, pts, { id: 'rock:q', key: 'mason', w: 2.2, h: h(4.4, 3.0, k), base: () => top - 0.1, len: 1.9, course: 0.62, e: 0.12, tone: old(0.74, 0.26), gone: 0.25, seed: k * 5 + 2 });
    up([[106, -659.5], [126.5, -659.5]], 41); up([[126.5, -657], [126.5, -633.5]], 42); up([[126.5, -631], [106, -631]], 43); up([[106, -633.5], [106, -657]], 44); b.set('debris'); b.tint(0.80, 0.74, 0.65); roof(ring(106.9, -658.6, 125.6, -631.9), top + 4.3);
  });

  /* ---------- the boat pits, and what is left of the temple east of the Great Pyramid ---------- */
  X.push(T => {
    [[141.0, 64.0], [141.5, -60.5]].forEach(([x, y], i) => { const a = 3.5, c = 25.8; GZ.cliff(T, [[x - a, y - c], [x + a, y - c], [x + a, y + c], [x - a, y + c], [x - a, y - c]], { id: 'rock:b' + i, top: (u, v) => Math.max(T.ground(u, v), T.ground(u + (u > x ? 1 : -1) * 1.5, v + (v > y ? 1 : -1) * 1.5)) + 0.03, foot: () => -8.2, tone: [0.90, 0.80, 0.67], deep: 0.35, back: 2.0, high: 7.5 }); });
    const R = K.RNG(8), B = (T.cells['basalt'] = { w: new EX.Walls(), raw: new EX.Raw(4096) }).raw; for (let x = 117; x < 168; x += 2.0) for (let y = -25; y < 25;) { const l = 1.4 + R() * 1.4, n = noise(x * 0.07 + 5, y * 0.07); y += l; if (n < -0.08 || Math.abs(x - 141) < 5 && Math.abs(y) > 21) continue; const v = 0.30 + 0.12 * R(), g = T.ground(x, y); GZ.block(B, 'granite', x + (R() - 0.5) * 0.4, y - l / 2, 0, g - 0.25, g + 0.05 + R() * 0.09, 1.9, l - 0.08, 0.06, [v, v * 1.0, v * 1.06], R); }
  });
})(typeof self !== 'undefined' ? self : this);
