/*
 * Explore, the Colosseum: the triumphal arches. Constantine's stands next to the building, with three ways through and pictures taken
 * from older monuments; the one for Titus is at the top of the Via Sacra and carries the treasure of Jerusalem inside; that of Septimius
 * Severus is seen at the far end of the Forum. All three come from arch() below (see explore/ in README.md).
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, X = L.extra, P = EX.parts, K = G.ASKit, R = L.ROMA, PI = Math.PI, lerp = K.lerp;
  const own = R.own = (T, id, far) => (T.cells[id] || (T.cells[id] = { w: new EX.Walls(), b: new K.Builder(T.detail), far })).b;

  /* ---------- a Corinthian column, foot at y = 0: a base, a shaft (plain or fluted), and a capital with two rows of leaves ---------- */
  R.corinth = (b, r, h, flutes, cut) => {
    const n = b.detail > 1 ? 20 : 12, bs = r * 0.95, cp = r * 2.35, H = cut || h - cp, e = [b.cr, b.cg, b.cb];
    b.box(-r * 1.38, 0, -r * 1.38, r * 1.38, bs * 0.34, r * 1.38, 'y'); b.lathe([[r * 1.34, bs * 0.34], [r * 1.40, bs * 0.50], [r * 1.30, bs * 0.64], [r * 1.12, bs * 0.72], [r * 1.22, bs * 0.86], [r * 1.05, bs]], n);
    if (flutes && b.detail) P.fluted(b, r, r * 0.87, bs, H, 24, 0.075); else b.lathe([[r, bs], [r * 0.985, bs + (H - bs) * 0.4], [r * 0.87, H]], n, true); if (cut) { b.lathe([[r * 0.87, H], [0.001, H + r * 0.2]], n); return; }
    b.lathe([[r * 0.93, H], [r * 0.93, H + cp * 0.05], [r * 0.86, H + cp * 0.08], [r * 0.90, H + cp * 0.5], [r * 1.12, H + cp * 0.84]], n); b.box(-r * 1.26, H + cp * 0.86, -r * 1.26, r * 1.26, h, r * 1.26); if (!b.detail) return;
    for (let row = 0; row < 2; row++) for (let i = 0; i < 8; i++) {   // leaves that bend over at the tip
      const a = (i + row / 2) / 8 * 2 * PI, s = Math.sin(a), c = Math.cos(a), w = r * 0.33, y0 = H + cp * (row ? 0.28 : 0.07), lh = cp * 0.40, q = [[0.94, 0, 1], [1.02, 0.45, 1.05], [1.20, 0.86, 0.9], [1.36, 0.96, 0.6], [1.40, 0.80, 0.4]].map(([d, y, k]) => { const x = s * d * r, z = c * d * r; return [[x - c * w * k, y0 + y * lh, z + s * w * k], [x + c * w * k, y0 + y * lh, z - s * w * k]]; });
      for (let j = 1; j < q.length; j++) { const m = 0.74 + 0.1 * j; b.cr = e[0] * m; b.cg = e[1] * m; b.cb = e[2] * m; b.quad(...q[j - 1][0], ...q[j - 1][1], ...q[j][1], ...q[j][0]); } [b.cr, b.cg, b.cb] = e;
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.push(); b.move(x * r * 1.02, H + cp * 0.78, z * r * 1.02); b.ball(r * 0.24, 7); b.pop(); }
  };

  /* ---------- carving in low relief: people, h tall, standing close together in front of a panel ---------- */
  // Someone in a cloak: body, folds that hang from the waist, the roll of cloth across the chest, a head with hair, and two arms
  R.fig = (b, x, y, z, h, rnd, lean) => {
    const hi = b.detail > 1, n = hi ? 9 : 6, s = rnd() < 0.5 ? -1 : 1, sw = (rnd() - 0.5) * 0.05, e = [b.cr, b.cg, b.cb]; b.push(); b.move(x, y, z); if (lean) b.roll(lean); b.turn((rnd() - 0.5) * 1.1); b.scale(h * (0.95 + 0.2 * rnd()), h, h * 0.8);
    b.loft([{ p: [0, 0, 0], r: [0.165, 0.10] }, { p: [sw * 0.4, 0.06, 0], r: [0.150, 0.095] }, { p: [sw, 0.36, 0], r: [0.135, 0.095] }, { p: [sw, 0.52, 0], r: [0.140, 0.10] }, { p: [sw * 0.6, 0.62, 0], r: [0.135, 0.095] }, { p: [0, 0.74, 0], r: [0.165, 0.095] }, { p: [0, 0.80, 0], r: [0.13, 0.075] }, { p: [0, 0.825, 0], r: [0.055, 0.05] }, { p: [0, 0.87, 0.005], r: [0.048, 0.05] }], n, {});
    b.push(); b.move(0, 0.915, 0.012); b.scale(0.86, 1.12, 1.05); b.ball(0.062, hi ? 9 : 6); b.pop(); b.cr *= 0.8; b.cg *= 0.8; b.cb *= 0.8; b.push(); b.move(0, 0.938, -0.006); b.scale(1.0, 0.95, 1.05); b.ball(0.066, hi ? 8 : 5); b.pop(); [b.cr, b.cg, b.cb] = e;
    if (hi) {
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55 + (rnd() - 0.5) * 0.25, c = Math.cos(a), d = Math.sin(a), t = 0.50 + 0.1 * rnd(); b.loft([{ p: [d * 0.160, 0.0, c * 0.100], r: 0.024 }, { p: [d * 0.146 + sw * 0.5, 0.2, c * 0.096], r: 0.019 }, { p: [d * 0.132 + sw, 0.38, c * 0.094], r: 0.014 }, { p: [d * 0.13 + sw, t, c * 0.094], r: 0.004 }], 5, {}); }
      b.loft([{ p: [-s * 0.15, 0.44, 0.04], r: 0.022 }, { p: [-s * 0.07, 0.50, 0.10], r: 0.032 }, { p: [s * 0.03, 0.60, 0.105], r: 0.032 }, { p: [s * 0.11, 0.72, 0.085], r: 0.028 }, { p: [s * 0.135, 0.80, 0.0], r: 0.024 }], 6, {});
      const el = [s * (0.20 + 0.05 * rnd()), 0.58 + 0.05 * rnd(), 0.05]; b.loft([{ p: [s * 0.15, 0.765, 0], r: 0.040 }, { p: el, r: 0.032 }, { p: [s * (0.06 + 0.16 * rnd()), 0.56 + 0.26 * rnd(), 0.15], r: 0.024 }], 6, { capEnd: true });
    }
    const up = rnd(); b.loft([{ p: [-s * 0.15, 0.765, 0], r: 0.040 }, up > 0.6 ? { p: [-s * 0.27, 0.73, 0.04], r: 0.032 } : { p: [-s * 0.20, 0.58, 0.03], r: 0.032 }, up > 0.6 ? { p: [-s * 0.30, 0.92, 0.07], r: 0.024 } : { p: [-s * 0.15, 0.44, 0.10], r: 0.024 }], hi ? 6 : 4, { capEnd: true });
    b.pop();
  };
  // Victory: she flies in sideways with a wreath, her wing behind her
  R.victory = (b, x, y, z, h, s, rnd) => { b.push(); b.move(x, y, z); R.fig(b, 0, 0, 0.03, h, rnd, -s * 0.85); for (let i = 0; i < 5; i++) { b.push(); b.move(s * h * 0.44, h * 0.42, 0); b.roll(s * (0.05 + i * 0.13)); b.taper(-h * 0.075, 0, -0.02, h * 0.075, h * (0.60 - i * 0.055), 0.03 + 0.012 * i, h * 0.045, 0.01); b.pop(); } b.pop(); };
  R.relief = (b, x0, y0, x1, y1, z, rnd, o) => {
    o = o || {}; const e = [b.cr, b.cg, b.cb], f = o.frame === undefined ? 0.10 : o.frame, d = o.deep || 0.10, dim = v => { b.cr = e[0] * v; b.cg = e[1] * v; b.cb = e[2] * v; }; if (f) { b.box(x0 - f, y0 - f, z - 0.02, x0, y1 + f, z + d); b.box(x1, y0 - f, z - 0.02, x1 + f, y1 + f, z + d); b.box(x0, y1, z - 0.02, x1, y1 + f, z + d); b.box(x0, y0 - f, z - 0.02, x1, y0, z + d); }
    dim(0.62); b.box(x0, y0, z - 0.01, x1, y1, z + 0.012, 'zxXyY'); if (b.detail || o.always) { const H = (y1 - y0) * (o.k || 0.74), n = Math.max(2, Math.round((x1 - x0) / (H * (o.gap || 0.30)))); for (let i = 0; i < n; i++) { dim(0.84 + 0.2 * rnd()); R.fig(b, lerp(x0, x1, (i + 0.5) / n) + (rnd() - 0.5) * H * 0.06, y0, z + H * 0.02, H * (0.90 + 0.2 * rnd()), rnd); } } [b.cr, b.cg, b.cb] = e;
  };
  R.archivolt = (b, x, y, w, h, m, z, d) => { const A = K.Arch({ type: 'two', k: 0.5, w, h }).head(b.detail > 1 ? 12 : 7), B = K.Arch({ type: 'two', k: 0.5, w: w + 2 * m, h: h + m }).head(b.detail > 1 ? 12 : 7); b.push(); b.move(x, y, z); const q = B.concat(A.slice().reverse()); let s = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; s += p[0] * r[1] - r[0] * p[1]; }); if (s < 0) q.reverse(); b.extrude(q, [], 0, d, {}); b.pop(); };

  /* ---------- an arch: o { id, x, y, deg, h, W, D: wide and deep, ways: [{x, w, h}], ped, col: [r, height], cols: [x...], out: how far in front, ent: [y0, y1], top, skin(b, v), post(b, v), flutes, face(b, rnd, which), text } ---------- */
  const arch = R.arch = (T, o) => {
    const b = own(T, o.id), rnd = K.RNG(o.seed || 9), { W, D } = o, hw = W / 2, hd = D / 2, g = o.h, [e0, e1] = o.ent, top = o.top, sl = (p, y0, y1, s) => b.box(-hw - p, y0, -hd - p, hw + p, y1, hd + p, s); P.stand(b, o.x, o.y, g, o.deg);
    o.skin(b, 1); b.push(); b.move(-hw, 0, hd); R.wall(b, W, -0.6, [[0, e1], [W, e1]], D, o.ways.map(a => ({ x: a.x + hw, w: a.w, h: a.h + 0.6 })), { dim: 0.8 }); b.pop(); b.box(-hw + 0.25, e1, -hd + 0.25, hw - 0.25, top - 0.7, hd - 0.25, 'y');
    sl(0.10, e0, e0 + (e1 - e0) * 0.30, ''); sl(0.06, e0 + (e1 - e0) * 0.62, e0 + (e1 - e0) * 0.66, ''); for (const [p, a, c] of [[0.22, 0.66, 0.76], [0.42, 0.76, 0.86], [0.50, 0.86, 1]]) sl(p, lerp(e0, e1, a), lerp(e0, e1, c), ''); sl(0.02, top - 0.75, top - 0.5, ''); sl(0.16, top - 0.5, top - 0.3, ''); sl(0.30, top - 0.3, top, ''); sl(0.0, e1, e1 + 0.45, 'y');
    for (const w of o.ways) { b.push(); for (const f of [0, 1]) { b.push(); b.turn(f * PI); const x = f ? -w.x : w.x; o.skin(b, 1.02); R.archivolt(b, x, 0, w.w, w.h, w.w * 0.10, hd, 0.12); const sp = w.h - w.w / 2; for (const s of [-1, 1]) b.box(x + s * (w.w / 2 + 0.32) - 0.40, sp - 0.34, hd - 0.1, x + s * (w.w / 2 + 0.32) + 0.40, sp, hd + 0.16); b.taper(x - 0.22, w.h - 0.1, hd, x + 0.22, w.h + w.w * 0.10 + 0.25, hd + 0.34, 0.10, 0, 'z'); b.pop(); } b.pop(); }
    for (const f of [0, 1]) {
      b.push(); b.turn(f * PI); b.move(0, 0, hd); const [r, ch] = o.col, pz = o.out, pd = pz + r * 1.55, ph = o.ped;
      o.cols.forEach((cx, i) => { const w = r * 1.62; o.skin(b, 0.97); b.box(cx - w, -0.6, 0, cx + w, 0.35, pd + 0.12, 'zy'); b.box(cx - w + 0.1, 0.35, 0, cx + w - 0.1, ph - 0.28, pd, 'zy'); b.box(cx - w - 0.04, ph - 0.28, 0, cx + w + 0.04, ph, pd + 0.12, 'z'); if (o.pedArt) { R.relief(b, cx - w + 0.26, 0.6, cx + w - 0.26, ph - 0.45, pd, rnd, { frame: 0.06, deep: 0.05, gap: 0.42 }); }
        (o.post ? o.post : o.skin)(b, 1, i); b.push(); b.move(cx, ph, pz); R.corinth(b, r, ch, o.flutes); b.pop(); o.skin(b, 0.98); if (pz > r) b.box(cx - r * 1.3, ph, 0, cx + r * 1.3, ph + ch, 0.12, 'zy'); const y = ph + ch, z = pz + r * 1.25; b.box(cx - r * 1.25, y, 0, cx + r * 1.25, lerp(e0, e1, 0.76), z, 'z'); b.box(cx - r * 1.25 - 0.22, lerp(e0, e1, 0.76), 0, cx + r * 1.25 + 0.22, lerp(e0, e1, 0.86), z + 0.22, 'z'); b.box(cx - r * 1.25 - 0.32, lerp(e0, e1, 0.86), 0, cx + r * 1.25 + 0.32, e1, z + 0.32, 'z'); if (o.onTop) o.onTop(b, cx, e1, pz, rnd); });
      if (o.face) o.face(b, rnd, f, T); b.pop();
    }
    if (o.inside) o.inside(b, rnd, T); b.pop();
    // what stops people: the piers between the ways through
    const F = P.frame(o.x, o.y, o.deg), xs = [-hw]; o.ways.forEach(w => xs.push(w.x - w.w / 2, w.x + w.w / 2)); xs.push(hw); const zz = hd + o.out + o.col[0] * 1.6; for (let i = 0; i < xs.length; i += 2) { const q = [[xs[i], -zz], [xs[i + 1], -zz], [xs[i + 1], zz], [xs[i], zz]].map(p => F(...p)); q.forEach((p, j) => { const n = q[(j + 1) % 4]; T.solidWalls.push([p[0], p[1], n[0], n[1]]); }); }
  };

  /* ---------- Constantine, 315: white and coloured marble, and carvings carried off from monuments two hundred years older ---------- */
  const WORDS = ['IMP · CAES · FL · CONSTANTINO · MAXIMO', 'P · F · AVGVSTO · S · P · Q · R', 'QVOD INSTINCTV DIVINITATIS MENTIS', 'MAGNITVDINE CVM EXERCITV SVO', 'TAM DE TYRANNO QVAM DE OMNI EIVS', 'FACTIONE VNO TEMPORE IVSTIS', 'REMPVBLICAM VLTVS EST ARMIS', 'ARCVM TRIVMPHIS INSIGNEM DICAVIT'];
  const mar = (r, g, c) => (b, v) => { b.set('oldmarble'); v = v || 1; b.tint(r * v, g * v, c * v); }, grey = mar(0.66, 0.655, 0.64), gold = mar(0.68, 0.57, 0.41), dusk = mar(0.52, 0.47, 0.445);
  const constantine = T => arch(T, {
    id: 'constantine', x: -111.2, y: -96.9, deg: 186.6, h: -0.45, seed: 31, W: 25.0, D: 5.4, ways: [{ x: 0, w: 6.5, h: 11.45 }, { x: -7.75, w: 3.36, h: 7.4 }, { x: 7.75, w: 3.36, h: 7.4 }], ped: 3.7, col: [0.46, 8.6], cols: [-11.1, -4.65, 4.65, 11.1], out: 1.05, ent: [12.3, 14.4], top: 21, skin: grey, post: gold, flutes: true, pedArt: true,
    onTop: (b, x, y, z, rnd) => { grey(b, 0.96); b.box(x - 0.62, y, 0, x + 0.62, y + 0.9, z + 0.5, 'z'); b.box(x - 0.55, y + 0.9, 0, x + 0.55, y + 5.9, 0.28, 'z'); dusk(b, 1.05); b.push(); b.move(x, y + 0.9, z - 0.05); P.figure(b, 1.62, false); b.pop(); void rnd; },
    face: (b, rnd, f, T) => {
      for (const s of [-1, 1]) {
        const c = s * 7.75; grey(b, 0.98); R.relief(b, c - 2.3, 7.95, c + 2.3, 8.95, 0.02, rnd, { frame: 0.08, k: 0.9, gap: 0.42 }); dusk(b, 1.0); b.box(c - 2.35, 9.1, 0, c + 2.35, 12.1, 0.03, 'z');
        for (const q of [-1, 1]) { const x = c + q * 1.2, y = 10.6; b.push(); b.move(x, y, 0.03); b.pitch(PI / 2); grey(b, 1.05); b.lathe([[1.14, 0], [1.14, 0.16], [0.98, 0.18], [0.96, 0.06]], b.detail > 1 ? 28 : 16); grey(b, 0.72); b.lathe([[0.97, 0.05], [0.001, 0.05]], b.detail > 1 ? 28 : 16); b.pop(); grey(b, 1.0); for (let i = 0; i < 4; i++) R.fig(b, x - 0.54 + i * 0.36, y - 0.72, 0.10, 1.2 + 0.2 * rnd(), rnd); grey(b, 1.0); R.relief(b, c + q * 1.35 - 0.98, 16.0, c + q * 1.35 + 0.98, 19.4, -0.22, rnd, { frame: 0.12, k: 0.62, gap: 0.26, deep: 0.16 }); }
        // winged Victories over the middle arch
        for (let i = 0; i < 2; i++) { grey(b, 1.0); R.victory(b, s * 3.15, 9.15, 0.04, 2.3, -s, rnd); }
      }
      grey(b, 1.04); b.box(-3.9, 15.0, -0.25, 3.9, 19.9, -0.12, 'z'); P.label(T, b, 0, 17.45, -0.06, 7.4, 4.5, WORDS, { col: '#2e261c', px: 110, size: 0.40, lead: 0.55 });
    },
    inside: (b, rnd) => { for (const s of [-1, 1]) { b.push(); b.move(s * 3.25, 0, 0); b.turn(-s * PI / 2); grey(b, 0.95); R.relief(b, -2.1, 2.2, 2.1, 5.4, 0.01, rnd, { frame: 0.12, k: 0.72, gap: 0.34 }); b.pop(); } }
  });

  /* ---------- Titus, about 81: one way through, with the treasure of the Temple of Jerusalem on one side of it ---------- */
  const old = mar(0.74, 0.715, 0.665), titus = T => {
    const tra = mar(0.70, 0.645, 0.555);
    arch(T, {
      id: 'titus', x: -307.8, y: -59.7, deg: 92.8, h: 5.75, seed: 12, W: 13.3, D: 4.7, ways: [{ x: 0, w: 5.36, h: 8.3 }], ped: 3.2, col: [0.32, 6.35], cols: [-6.1, -3.35, 3.35, 6.1], out: 0.28, ent: [9.55, 11.3], top: 15.4, skin: tra, post: (b, v, i) => i % 3 ? old(b, 1) : tra(b, 1), flutes: true,
      face: (b, rnd, f, T) => {
        old(b, 1); b.box(-3.0, 0.6, -0.01, -2.7, 9.5, 0.05); b.box(2.7, 0.6, -0.01, 3.0, 9.5, 0.05); R.relief(b, -6.4, 10.15, 6.4, 10.72, 0.10, rnd, { frame: 0, k: 0.94, gap: 0.62 }); for (const s of [-1, 1]) { R.victory(b, s * 2.55, 7.25, 0.04, 1.85, -s, rnd); for (const x of [4.7]) { tra(b, 0.9); b.box(s * x - 0.7, 5.2, 0, s * x + 0.7, 7.4, 0.06, 'z'); } }
        if (f) { tra(b, 1.05); b.box(-4.0, 11.95, -0.26, 4.0, 14.5, -0.14, 'z'); return; } old(b, 1.05); b.box(-4.0, 11.95, -0.26, 4.0, 14.5, -0.14, 'z'); P.label(T, b, 0, 13.22, -0.12, 7.5, 2.35, ['SENATVS', 'POPVLVSQVE · ROMANVS', 'DIVO · TITO · DIVI · VESPASIANI · F', 'VESPASIANO · AVGVSTO'], { col: '#4c4336', px: 100, size: 0.44, lead: 0.57 });
      },
      inside: (b, rnd) => {
        // the vault, with its deep square coffers and a rose in each
        const r = 2.68, sp = 8.3 - r, na = b.detail > 1 ? 9 : 7, nz = 5, zz = 2.2; old(b, 0.9); for (let i = 0; i < na; i++) for (let j = 0; j < nz; j++) { const a0 = i / na * PI, a1 = (i + 1) / na * PI, z0 = lerp(-zz, zz, j / nz), z1 = lerp(-zz, zz, (j + 1) / nz), pt = (u, v, q) => { const a = lerp(a0, a1, u), k = r - 0.02 - q; return [Math.cos(a) * k, sp + Math.sin(a) * k, lerp(z0, z1, v)]; }, m = 0.17, O = [pt(0, 0, 0.14), pt(1, 0, 0.14), pt(1, 1, 0.14), pt(0, 1, 0.14)], I = [pt(m, m, 0.14), pt(1 - m, m, 0.14), pt(1 - m, 1 - m, 0.14), pt(m, 1 - m, 0.14)], B = [pt(m + 0.06, m + 0.06, 0), pt(1 - m - 0.06, m + 0.06, 0), pt(1 - m - 0.06, 1 - m - 0.06, 0), pt(m + 0.06, 1 - m - 0.06, 0)]; for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; old(b, 0.92); b.quad(...O[k], ...O[n], ...I[n], ...I[k]); old(b, 0.66); b.quad(...I[k], ...I[n], ...B[n], ...B[k]); } old(b, 0.6); b.quad(...B[0], ...B[1], ...B[2], ...B[3]); if (b.detail > 1) { const c = pt(0.5, 0.5, 0.05); b.push(); b.move(...c); old(b, 0.95); b.ball(0.11, 6); b.pop(); } }
        // the two pictures
        for (const s of [-1, 1]) {
          b.push(); b.move(s * r, 0, 0); b.turn(-s * PI / 2); old(b, 0.98); const south = s < 0; R.relief(b, -1.9, 3.3, 1.9, 5.45, 0.01, rnd, { frame: 0.14, deep: 0.16, k: south ? 0.60 : 0.76, gap: 0.30, always: true });
          if (south) {   // the seven-armed lamp, carried shoulder high
            old(b, 1.12); b.push(); b.move(-0.25, 4.32, 0.14); b.roll(0.05); b.box(-0.035, 0, -0.03, 0.035, 0.98, 0.05); b.taper(-0.24, -0.02, -0.05, 0.24, 0.16, 0.07, 0.10, 0.0, ''); for (let k = 1; k < 4; k++) { const q = k * 0.17, m = b.detail > 1 ? 10 : 6; for (let i = 0; i < m; i++) { const a = PI + i / m * PI, c = PI + (i + 1) / m * PI, e = 0.026, p = (t, v) => [Math.cos(t) * v, 0.92 + Math.sin(t) * v * 1.05]; const A = p(a, q - e), B = p(a, q + e), C = p(c, q + e), D = p(c, q - e); b.quad(A[0], A[1], 0.05, B[0], B[1], 0.05, C[0], C[1], 0.05, D[0], D[1], 0.05); b.quad(B[0], B[1], -0.03, C[0], C[1], -0.03, C[0], C[1], 0.05, B[0], B[1], 0.05); b.quad(D[0], D[1], -0.03, A[0], A[1], -0.03, A[0], A[1], 0.05, D[0], D[1], 0.05); } } for (let k = -3; k < 4; k++) { b.box(k * 0.17 - 0.045, 0.92, -0.03, k * 0.17 + 0.045, 1.0, 0.06); b.taper(k * 0.17 - 0.03, 1.0, -0.02, k * 0.17 + 0.03, 1.08, 0.04, 0.03, 0.03); } b.pop(); b.box(-1.3, 4.24, 0.10, 0.8, 4.31, 0.2); old(b, 1.05); b.box(1.15, 3.32, 0.02, 1.3, 5.2, 0.2); b.box(1.15, 5.05, 0.02, 1.86, 5.2, 0.2); }
          else { old(b, 1.08); for (let k = 0; k < 4; k++) { const x = -0.6 - k * 0.26; b.push(); b.move(x, 3.9, 0.14 + k * 0.02); b.roll(0.12); b.scale(1, 1, 0.5); b.box(-0.16, 0, -0.12, 0.16, 0.42, 0.12); b.pop(); b.push(); b.move(x - 0.12, 4.24, 0.2); b.roll(0.55); b.box(-0.07, 0, -0.05, 0.07, 0.5, 0.06); b.move(0, 0.48, 0); b.roll(0.9); b.box(-0.06, -0.05, -0.05, 0.06, 0.32, 0.06); b.pop(); for (const w of [-0.1, 0.1]) b.box(x + w - 0.03, 3.36, 0.1, x + w + 0.03, 3.95, 0.17); } b.push(); b.move(0.75, 3.75, 0.12); b.pitch(PI / 2); b.lathe([[0.42, 0], [0.42, 0.1], [0.34, 0.1], [0.34, 0]], 18); b.pop(); b.box(0.35, 4.0, 0.02, 1.25, 4.55, 0.2); R.fig(b, 0.95, 4.5, 0.12, 0.85, rnd); }
          b.pop();
        }
      }
    });
  };

  X.push(T => { constantine(T); titus(T); });
})(typeof self !== 'undefined' ? self : this);
