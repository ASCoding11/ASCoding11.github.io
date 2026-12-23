/*
 * Explore, the Colosseum: the outer wall where it still stands, with its three rows of arches, its half columns and the plain storey on
 * top, the two brick supports that keep its ends from falling, the corridors behind it, and the third wall, which is what faces the
 * street on the south side, where the outer two rings were carted away for building stone (see explore/ in README.md).
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, X = L.extra, P = EX.parts, K = G.ASKit, R = L.ROMA, PI = Math.PI, lerp = K.lerp, at = R.at;
  const ARCH = 4.2, SILL = [0.38, 12.85, 24.3], HEAD = [7.43, 19.3, 30.7];      // how wide the arches are; where each row starts and ends
  const ROMAN = n => [['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]].reduce((s, [c, v]) => { while (n >= v) { s += c; n -= v; } return s; }, '');
  R.number = k => k % 20 === 0 ? 0 : k - Math.floor(k / 20);      // the four ends had no number

  /* ---------- one bay of the outer wall ---------- */
  function bay(T, k) {
    const b = R.cell(T, k, 'out'), rnd = K.RNG(900 + k * 7), f = R.standRing(b, k - 0.5, k + 0.5, 0), W = f.L, c = W / 2, tone = 0.93 + 0.1 * rnd(), sooty = K.sstep(24, 31, k) * (1 - 0.45 * K.sstep(43, 50, k)), v = tone * (1.04 - 0.16 * sooty), blocked = k <= 25;
    for (let s = 0; s < 3; s++) {
      const [y0, y1] = R.S[s], sill = SILL[s], head = HEAD[s], shade = v * [0.94, 1, 1.02][s];
      R.trav(b, shade); R.wall(b, W, y0, [[0, y1], [W, y1]], 2.7, [{ x: c, y: sill, w: ARCH, h: head - sill }], { inner: q => R.trav(q, 0.62), dim: 0.66 });
      R.trav(b, shade * 0.98); R.voussoirs(b, c, sill, ARCH, head - sill, 0.62, 0.05, rnd);
      // the band of mouldings over each row of arches: three steps, a plain strip, a ledge that throws the rain off
      const e = y1 - [2.35, 2.1, 2.1][s], h = y1 - e, out = [0.62, 0.62, 0.62][s], prof = [[0, e], [out, e], [out, e + h * 0.12], [out + 0.05, e + h * 0.13], [out + 0.05, e + h * 0.27], [out + 0.11, e + h * 0.29], [out + 0.13, e + h * 0.36], [out + 0.02, e + h * 0.38], [out + 0.02, e + h * 0.64], [out + 0.22, e + h * 0.70], [out + 0.26, e + h * 0.78], [out + 0.58, e + h * 0.80], [out + 0.60, e + h * 0.92], [out + 0.68, y1], [0, y1 + 0.02]];
      R.trav(b, shade * 1.02); b.run(prof, -0.045, W + 0.045, k === 56 || k === 24);
      // a parapet's worth of wall under the upper arches, standing out below each column
      if (s) { b.run([[0, y0], [0.42, y0], [0.42, y0 + 0.34], [0.26, y0 + 0.42], [0.26, sill - 0.36], [0.40, sill - 0.26], [0.42, sill - 0.04], [0, sill]], -0.02, W + 0.02, false); }
      // the half columns stand on the joints between the bays: the left one here, and the right one on the last bay
      for (const x of k === 56 ? [0, W] : [0]) { const base = s ? sill : y0, r = [0.50, 0.48, 0.47][s]; R.trav(b, shade * (0.95 + 0.1 * rnd())); if (s) b.box(x - 0.68, y0, 0, x + 0.68, sill - 0.02, 0.72, 'zy'); b.push(); b.move(x, 0, 0.16); R.half(b, r, base, e, ['tuscan', 'ionic', 'corinth'][s]); b.pop(); }
      if (blocked) {      // the last arches next to the brick support were walled up, cracks and all
        R.newbrick(b, 0.92); b.push(); b.move(c, sill, -0.9); const a = K.Arch({ type: 'two', k: 0.5, w: ARCH, h: head - sill }).outline(b.detail ? 9 : 6); b.extrude(a, [], -0.8, 0, { back: true, sides: false }); if (k === 25 && s) { b.set('black'); b.tint(0.02); } b.pop();
        R.solid(T, k - 0.3, 1.2, k + 0.3, 1.2, y0 - 1, y1 - 1);
      }
    }
    attic(T, b, k, W, v, rnd);
    // the number of the gate, cut over the arch and once painted red
    const n = R.number(k); if (n) P.label(T, b, c, 7.75, 0.645, 1.7, 0.52, ROMAN(n), { col: '#7a4a38', px: 80, size: 0.44 });
    b.pop();
    piers(T, k, 0, 2.7, ARCH);
    if (!blocked) for (const [lo, s] of [[10.5, 1]]) R.solid(T, k - 0.36, 1.35, k + 0.36, 1.35, lo, SILL[s] + 0.2);
  }
  // the sides and ends of the pier between this arch and the next: nobody walks through those
  function piers(T, k, d0, d1, w) {
    const c = at(k + 0.5, (d0 + d1) / 2), a = at(k, d0), e = at(k + 1, d0), W = Math.hypot(e.x - a.x, e.y - a.y), g = (1 - w / W) / 2; R.solid(T, k + 0.5 - g, d0, k + 0.5 - g, d1); R.solid(T, k + 0.5 + g, d0, k + 0.5 + g, d1); R.solid(T, k + 0.5 - g, d0, k + 0.5 + g, d0); R.solid(T, k + 0.5 - g, d1, k + 0.5 + g, d1); return c;
  }
  R.piers = piers;

  /* ---------- the plain storey at the top ---------- */
  function attic(T, b, k, W, v, rnd) {
    const [y0, y1] = R.S[3], c = W / 2, low = k % 2 === 0, high = !low, holes = [];
    if (low) holes.push({ x: c, y: 34.75, w: 1.15, h: 0.95, type: 'flat' }); if (high) holes.push({ x: c, y: 40.6, w: 1.75, h: 2.45, type: 'flat' });
    // near the brick support the top has gone, step by step
    const lost = k < 26 ? [44.6, 47.2][k - 24] : y1, top = lost < y1 ? R.broken(0, W, x => lost + x / W * 1.6, rnd, 1.0, 1.1) : [[0, y1], [W, y1]];
    R.trav(b, v * 1.03); b.push(); R.wall(b, W, y0, top, 1.7, [], { inner: q => k % 9 === 4 ? R.tufa(q, 1.2) : R.trav(q, 0.62 + 0.08 * rnd()), dim: 0.6 }); b.pop();
    // seen from inside: brick up to where the topmost seats of wood leaned on it, blocks used a second time above, and the holes the beams went in
    b.push(); b.move(0, 0, -1.7); R.brick(b, 0.82); const lo = Math.min(top[0][1], top[top.length - 1][1]) - 0.4, hb = Math.min(lo, 40.6 + 1.2 * K.vnoise(k * 0.6, 8)); b.box(-0.02, y0, -0.32, W + 0.02, hb, 0.1, 'xX'); if (lo > 43) b.box(-0.02, 43.1, -0.16, W + 0.02, 43.45, 0.1, 'xX'); b.set('black'); b.tint(0.045); for (let i = 0; i < 5; i++) for (const [y, z] of [[36.6, -0.325], [38.9, -0.325], [42.2, -0.005], [44.6, -0.005], [46.6, -0.005]]) if (y < lo - 0.6 && rnd() < 0.8) { const x = W * (i + 0.3 + 0.4 * rnd()) / 5, r = 0.10 + 0.07 * rnd(); b.box(x - r, y, z - 0.004, x + r, y + 0.34, z, 'ZxXyY'); } b.pop();
    holes.forEach(h => { b.push(); b.set('black'); b.tint(0.05); b.box(h.x - h.w / 2, h.y, 0.012, h.x + h.w / 2, h.y + h.h, 0.016, 'zxXyY'); R.trav(b, v * 1.05); for (const q of [-1, 1]) b.box(h.x + q * (h.w / 2 + 0.09) - 0.09, h.y - 0.12, 0, h.x + q * (h.w / 2 + 0.09) + 0.09, h.y + h.h + 0.12, 0.10, 'z'); b.box(h.x - h.w / 2 - 0.2, h.y + h.h, 0, h.x + h.w / 2 + 0.2, h.y + h.h + 0.18, 0.14, 'z'); b.box(h.x - h.w / 2 - 0.2, h.y - 0.18, 0, h.x + h.w / 2 + 0.2, h.y, 0.14, 'z'); b.pop(); });
    R.trav(b, v * 1.04); b.run([[0, y0], [0.34, y0], [0.34, y0 + 0.4], [0.20, y0 + 0.5], [0.20, 35.75], [0.32, 35.85], [0.34, 36.05], [0, 36.07]], -0.02, W + 0.02, false);
    for (const x of k === 56 ? [0, W] : [0]) { b.box(x - 0.66, y0, 0, x + 0.66, 36.05, 0.46, 'zy'); b.box(x - 0.62, 36.05, 0, x + 0.62, 36.45, 0.42, 'zy'); if (lost < y1 && k === 24) continue; b.box(x - 0.50, 36.45, 0, x + 0.50, 44.3, 0.28, 'zyY'); b.taper(x - 0.62, 45.75, 0, x + 0.62, 44.3, 0.42, 0.11, 0.08, 'zy'); for (const q of [44.62, 45.1]) b.box(x - 0.57, q, 0, x + 0.57, q + 0.2, 0.36, 'z'); b.box(x - 0.66, 45.75, 0, x + 0.66, 46.0, 0.44, 'z'); }
    if (lost < y1) return;
    // three brackets to a bay, 240 in all when the ring was whole: masts stood on them and went up through the ledge
    for (let i = 0; i < 3; i++) { const x = W * (i + 0.5) / 3 + (i - 1) * 0.12; R.trav(b, v * 0.98); b.box(x - 0.29, 43.0, 0, x + 0.29, 43.62, 0.68, 'z'); b.taper(x - 0.25, 43.0, 0, x + 0.25, 42.5, 0.52, 0.03, 0.14, 'zy'); }
    R.trav(b, v * 1.05); b.run([[0, 46.0], [0.34, 46.0], [0.34, 46.35], [0.40, 46.4], [0.40, 46.8], [0.32, 46.84], [0.32, 47.3], [0.5, 47.42], [0.56, 47.6], [0.92, 47.66], [0.95, 48.15], [1.02, y1], [0, y1 + 0.02]], -0.05, W + 0.05, k === 56);
    if (b.detail) for (let i = 0; i < 3; i++) { const x = W * (i + 0.5) / 3 + (i - 1) * 0.12; b.set('black'); b.tint(0.05); b.box(x - 0.2, 47.42, 0.40, x + 0.2, 47.64, 0.60, 'zxXYy'); }
  }

  /* ---------- the corridors behind the wall, and the walls between them ---------- */
  // height of the third wall: tall behind the standing side, two broken storeys everywhere else
  R.top3 = u => { const n = K.vnoise(u * 0.9 + 3, 2.5), tall = K.sstep(27, 31, u) * (1 - K.sstep(50, 55, u)); return lerp(22.35 + Math.max(0, n * 5.5 - 2.2) - (K.sstep(4, 7, u) - K.sstep(9, 12, u)) * 2.6, lerp(35.0 + n * 0.7, R.F3 - 0.12, K.sstep(29.6, 30.4, u) * (1 - K.sstep(50.6, 51.4, u))), tall); };
  function behind(T, k) {
    const b = R.cell(T, k, 'mid'), rnd = K.RNG(300 + k * 13), n = b.detail > 1 ? 9 : b.detail ? 6 : 4, terrace = k >= 31 && k <= 50, top2 = terrace ? 35.35 : lerp(30.5, 23.2, Math.min(1, Math.abs(k - 40.5) / 16)) + 1.5 * rnd();
    // the second wall
    let f = R.standRing(b, k - 0.5, k + 0.5, R.W2[0]); const c = f.L / 2, arch = y => [{ x: c, y: y === 0 ? R.F0 : y, w: 4.0, h: y === 0 ? 7.0 : 6.6 }];
    R.trav(b, 0.72); R.wall(b, f.L, R.F0, [[0, 10.9], [f.L, 10.9]], 2.1, arch(0), { inner: q => R.trav(q, 0.6), dim: 0.62 });
    R.trav(b, 0.80); R.wall(b, f.L, 10.9, [[0, 22.9], [f.L, 22.9]], 2.1, [{ x: c, y: R.F1, w: 4.0, h: 6.8 }], { inner: q => R.brick(q, 0.72), dim: 0.66 });
    R.brick(b, 0.82); R.wall(b, f.L, 22.9, R.broken(0, f.L, () => top2, rnd, terrace ? 0.05 : 1.4, 1.1), 1.7, [{ x: c, y: 23.6, w: 2.4, h: 4.6 }], { inner: q => R.brick(q, 0.86), dim: 0.66 }); b.pop(); piers(T, k - 1, R.W2[0], R.W2[1], 4.0);
    // vaults over the outer corridor and the one behind it, with the floors that lie on them
    for (const [d0, d1] of [[R.W1[1], R.W2[0]], [R.W2[1], R.W3[0]]]) {
      const r = (d1 - d0) / 2 * 0.94; R.rough(b, 0.62); R.vault(b, k - 0.5, k + 0.5, d0 - 0.05, d1 + 0.05, 10.55 - r, r, n, 0.35); R.rough(b, 0.70); R.vault(b, k - 0.5, k + 0.5, d0 - 0.05, d1 + 0.05, 22.3 - r, r, n, 0.3);
      R.slabs(b, 0.80); R.floor(b, k - 0.5, k + 0.5, d0 - 0.4, d1 + 0.4, R.F1); R.rough(b, 0.9); if (!terrace) R.floor(b, k - 0.5, k + 0.5, d0, d1, 22.95);
      else { R.brick(b, 0.7); R.vault(b, k - 0.5, k + 0.5, d0 - 0.05, d1 + 0.05, 33.7 - r, r, n, 0.3); R.slabs(b, 0.92); R.floor(b, k - 0.5, k + 0.5, d0 - 1.3, d1 + 2.2, R.F3); }
    }
    R.slabs(b, 0.80); R.floor(b, k - 0.5, k + 0.5, R.W2[0] - 0.3, R.W2[1] + 0.3, R.F1); R.floor(b, k - 0.5, k + 0.5, 0.9, R.W1[1] + 0.4, R.F1);
  }
  // the third wall: open arches below and above, all the way round. On the south side it is the front of the building
  function third(T, k) {
    const b = R.cell(T, k, 'mid'), rnd = K.RNG(500 + k * 11), N = k >= 24 && k <= 56, f = R.standRing(b, k - 0.5, k + 0.5, R.W3[0]), W = f.L, c = W / 2, top = R.broken(0, W, x => R.top3(k - 0.5 + x / W), rnd, N && k > 30 && k < 51 ? 0.06 : 1.5, 1.2), v = N ? 0.72 : 0.72 + 0.12 * rnd(), high = R.top3(k) > 28;
    R.trav(b, v); R.wall(b, W, R.F0, [[0, 10.6], [W, 10.6]], 2.1, [{ x: c, y: R.F0, w: 3.7, h: 6.9 }], { inner: q => R.trav(q, 0.66), dim: 0.64 });
    if (!N) { R.trav(b, v); R.voussoirs(b, c, R.F0, 3.7, 6.9, 0.60, 0.05, rnd); b.run([[0, 9.75], [0.10, 9.75], [0.12, 10.1], [0.3, 10.22], [0.34, 10.55], [0, 10.62]], -0.01, W + 0.01, false); for (const x of [0]) { b.box(x - 0.52, R.F0, 0, x + 0.52, 9.75, 0.16, 'zyY'); b.box(x - 0.60, R.F0, 0, x + 0.60, R.F0 + 0.5, 0.24, 'zy'); b.box(x - 0.62, 9.3, 0, x + 0.62, 9.75, 0.26, 'z'); } }
    (N ? R.trav : k % 7 < 3 ? R.brick : R.trav)(b, N ? 0.8 : v * 0.98); R.wall(b, W, 10.6, high ? [[0, 22.9], [W, 22.9]] : top, 2.1, [{ x: c, y: R.F1, w: 3.7, h: 6.9 }], { inner: q => R.brick(q, 0.90), dim: 0.66 });
    if (!N) { R.trav(b, v); R.voussoirs(b, c, R.F1, 3.7, 6.9, 0.58, 0.05, rnd); if (rnd() < 0.75) b.run([[0, 21.2], [0.10, 21.2], [0.12, 21.5], [0.3, 21.6], [0.34, 21.9], [0, 21.96]], -0.01, W + 0.01, k % 5 === 0); b.box(-0.50, 10.6, 0, 0.50, Math.min(21.2, R.top3(k - 0.5) - 1), 0.15, 'zy'); }
    if (high) { R.brick(b, 0.86); R.wall(b, W, 22.9, top, 1.6, [{ x: c, y: 23.8, w: 1.7, h: 3.2 }], { inner: q => R.brick(q, 0.96), dim: 0.66 }); }
    if (b.detail) { b.push(); b.move(W, 0, -2.1); b.turn(PI); R.patches(b, W, 10.8, high ? 22.8 : Math.min(top[0][1], top[top.length - 1][1]) - 1.2, 9, rnd, (x, y, rx, ry) => y - ry < 19.4 && Math.abs(x - c) < 2.1 + rx); if (high) { b.move(0, 0, -0.5); R.patches(b, W, 23, 33.6, 7, rnd, (x, y, rx, ry) => y - ry < 27.4 && Math.abs(x - c) < 1.1 + rx); b.set('black'); b.tint(0.05); for (let i = 0; i < 9; i++) { const x = W * rnd(), y = 27.6 + 6 * rnd(); b.box(x - 0.13, y, 0.004, x + 0.13, y + 0.3, 0.008, 'zxXyY'); } } b.pop(); if (!N) R.patches(b, W, 19.4, 21, 3, rnd, null, [R.brick, R.brick, R.tufa]); }
    b.pop(); piers(T, k - 1, R.W3[0], R.W3[1], 3.7);
    if (!N) { const q = at(k - 0.34, R.W3[0] + 0.5), s = at(k + 0.34, R.W3[0] + 0.5); R.rail(T, [[q.x, q.y], [s.x, s.y]], R.F1, { b }); }
  }

  /* ---------- the two supports ---------- */
  // 1807, at the east end: a plain mass of brick, put up in a hurry after an earthquake. 1827, at the west end: arches that go on, in brick, and step down
  function supports(T) {
    let b = R.cell(T, 23, 'out'), f = R.standRing(b, 21.35, R.N0, 0), W = f.L; R.newbrick(b, 0.96); b.push(); b.extrude([[0, 0], [W, 0], [W, 46.6], [W - 0.9, 46.4], [W * 0.62, 34], [W * 0.30, 16], [0.4, 3.2], [0, 3]], [], -6.6, 0.06, { back: true }); R.trav(b, 1.0); b.box(-0.2, 0, -6.8, W, 1.1, 0.22, 'y'); for (const y of [10.4, 22.2, 33.8]) { const x = y < 12 ? W * 0.20 : y < 24 ? W * 0.42 : W * 0.63; b.box(x, y, 0.06, W, y + 0.35, 0.16, 'z'); } b.pop();
    R.trav(b, 1.0); b.box(W * 0.66 - 1.2, 25.5, 0.05, W * 0.66 + 1.2, 27.3, 0.14, 'z'); P.label(T, b, W * 0.66, 26.4, 0.16, 2.2, 1.5, ['PIVS·VII', 'P·M', 'ANNO·VII'], { col: '#40332a', px: 60, size: 0.34, lead: 0.46 }); b.pop(); [[21.35, 0, 21.35, 6.6], [21.35, 0, 23.5, 0], [21.35, 6.6, 23.5, 6.6]].forEach(q => R.solid(T, ...q));
    const tops = [[47.6, 37.0], [35.0, 25.0], [23.0, 12.2]];
    for (let i = 0; i < 3; i++) {
      const k = 57 + i, rnd = K.RNG(70 + i); b = R.cell(T, k, 'out'); f = R.standRing(b, k - 0.5, k + 0.5, 0); W = f.L; const c = W / 2, [h0, h1] = tops[i], holes = []; for (let s = 0; s < 3 - i; s++) holes.push({ x: c - (s === 2 - i ? 0.5 : 0), y: SILL[s], w: 3.7, h: HEAD[s] - SILL[s] - (s === 2 - i ? 0.7 : 0) });
      R.newbrick(b, 0.98); R.wall(b, W, R.F0, [[0, h0], [W, h1]], 2.7, holes, { back: true, dim: 0.7 }); R.trav(b, 1.0); holes.forEach((h, s) => { R.voussoirs(b, h.x, h.y, h.w, h.h, 0.55, 0.05, rnd); for (const x of [0.05, W - 0.05]) { const y = s ? R.S[s][0] : R.F0, e = SILL[s] + (s ? 7.3 : 7.6); if (y > lerp(h0, h1, x / W) - 9) continue; b.box(x - 0.6, y, 0, x + 0.6, y + 0.6, 0.3, 'zy'); R.newbrick(b, 0.96); b.box(x - 0.5, y + 0.6, 0, x + 0.5, e, 0.2, 'zyY'); R.trav(b, 1.0); b.box(x - 0.6, e, 0, x + 0.6, e + 0.5, 0.32, 'z'); } });
      for (let s = 0; s < 3; s++) { const y = R.S[s][1]; if (y > h0) continue; const x1 = Math.min(W, W * (h0 - y) / (h0 - h1)); b.run([[0, y - 1.0], [0.18, y - 1.0], [0.2, y - 0.5], [0.5, y - 0.4], [0.55, y], [0, y + 0.02]], 0, x1, true); }
      b.push(); b.move(0, h0, 0); b.roll(Math.atan2(h1 - h0, W)); b.box(-0.05, 0, -2.85, Math.hypot(W, h1 - h0) + 0.05, 0.28, 0.2, 'y'); b.pop(); b.pop(); piers(T, k - 1, 0, 2.7, 3.7); if (i === 2) piers(T, k, 0, 2.7, 3.7);
    }
  }

  /* ---------- the ground outside: two steps, the wide stone pavement, the boundary stones, and the new square on the south side ---------- */
  function ground(T) {
    const D = T.decks = T.decks || [], ring = d => R.line(d, 160);
    // the terrace at the top of the north side: a floor between two walls, a railing towards the arena; and the lift that goes up to it
    const arc = (d, u0, u1) => Array.from({ length: 61 }, (_, i) => { const p = at(lerp(u0, u1, i / 60), d); return [p.x, p.y]; }), U0 = 30.55, U1 = 50.45; D.push({ p: [arc(9.2, U0, U1).concat(arc(16.2, U0, U1).reverse())], h: R.F3 }); for (let u = 30; u < 51; u++) { R.solid(T, Math.max(u, U0), R.W2[1] - 0.35, Math.min(u + 1, U1), R.W2[1] - 0.35, 33, 37); }
    for (let i = 0; i < 10; i++) R.rail(T, arc(15.9, U0 + i * (U1 - U0) / 10, U0 + (i + 1) * (U1 - U0) / 10).filter((_, j) => j % 15 === 0), R.F3, { b: R.cell(T, 30 + i * 2, 'mid'), h: 1.15 }); for (const u of [U0, U1]) R.rail(T, [at(u, 9.3), at(u, 15.9)].map(p => [p.x, p.y]), R.F3, { b: R.cell(T, u, 'mid') });
    const lp = at(36.5, 10.72), l = R.cell(T, 36, 'mid'), h = 1.0, H = R.F3 + 2.7; P.stand(l, lp.x, lp.y, 0, R.az(-lp.nx, -lp.ny)); R.iron(l, 1.1); for (const x of [-h, h]) for (const z of [-h, h]) l.box(x - 0.06, R.F0, z - 0.06, x + 0.06, H, z + 0.06, 'y'); for (let y = R.F0 + 1.3; y < H; y += 1.3) for (const s of [-1, 1]) { l.box(-h, y - 0.03, s * h - 0.03, h, y + 0.03, s * h + 0.03, 'xX'); l.box(s * h - 0.03, y - 0.03, -h, s * h + 0.03, y + 0.03, h, 'zZ'); } l.box(-h - 0.1, H - 0.05, -h - 0.1, h + 0.1, H + 0.1, h + 0.1); l.set('trim'); for (const y of [R.F0, R.F1, R.F3]) { l.tint(0.42, 0.42, 0.43); l.box(-0.62, y, h - 0.02, -0.01, y + 2.15, h + 0.05, 'y'); l.box(0.01, y, h - 0.02, 0.62, y + 2.15, h + 0.05, 'y'); l.tint(0.75, 0.2, 0.14); l.box(0.74, y + 1.05, h + 0.02, 0.86, y + 1.25, h + 0.08); } l.tint(0.3, 0.3, 0.31); l.box(-h, R.F0, -h, h, H, h - 0.1, 'yYZ'); l.pop(); const LF = P.frame(lp.x, lp.y, R.az(-lp.nx, -lp.ny)), lq = [[-h, -h], [h, -h], [h, h], [-h, h]].map(p => LF(...p)); lq.forEach((p, i) => { const n = lq[(i + 1) % 4]; T.solidWalls.push([p[0], p[1], n[0], n[1]]); }); D.push({ p: [ring(0), ring(R.EDGE)], h: R.F0 }); D.push({ p: [ring(-0.42), ring(0)], h: 0.19 }); D.push({ p: [ring(-17.6), ring(0)], h: 0.03 });
    for (let k = 0; k < 80; k++) {
      const b = R.cell(T, k, 'low'), south = k >= 60 || k <= 20; for (let j = 0; j < 2; j++) { const u0 = k - 0.5 + j / 2, u1 = u0 + 0.5; R.slabs(b, 0.72); R.floor(b, u0, u1, -17.6, -0.40, 0.03); R.slabs(b, 0.84); R.floor(b, u0, u1, -0.42, 0.05, 0.19); R.floor(b, u0, u1, 0, 1.2, R.F0); R.slabs(b, south ? 0.90 : 0.70); R.floor(b, u0, u1, 1.2, 16.2, R.F0); R.earth(b, 0.80); R.floor(b, u0, u1, 16.2, 49.4, R.F0); R.slabs(b, 0.74); R.floor(b, u0, u1, 49.4, R.EDGE, R.F0);
        for (const [d, h] of [[-0.42, 0], [0, 0.19]]) { const p = at(u0, d), q = at(u1, d); R.slabs(b, 0.8); b.quad(p.x, h, -p.y, q.x, h, -q.y, q.x, h + 0.19, -q.y, p.x, h + 0.19, -p.y); } const p = at(u0, -17.6), q = at(u1, -17.6); b.quad(p.x, -0.4, -p.y, q.x, -0.4, -q.y, q.x, 0.03, -q.y, p.x, 0.03, -p.y); }
      // where the lost pillars stood: low blocks of new travertine, in two rows
      if (k >= 60 || k <= 19) for (const [d0, d1] of [R.W1, R.W2]) { const p = R.standRay(b, k + 0.5, d0); R.white(b, 1); b.tint(0.80, 0.77, 0.70); b.box(0, R.F0, -1.2, d1 - d0, R.F0 + 0.40, 1.2, 'y'); b.pop(); const c = at(k + 0.5, d0), W = Math.hypot(at(k + 1, d0).x - at(k, d0).x, at(k + 1, d0).y - at(k, d0).y), g = 1.2 / W; [[k + 0.5 - g, d0, k + 0.5 + g, d0], [k + 0.5 - g, d1, k + 0.5 + g, d1], [k + 0.5 - g, d0, k + 0.5 - g, d1], [k + 0.5 + g, d0, k + 0.5 + g, d1]].forEach(q => R.solid(T, ...q, -1, 0.7)); void p; void c; }
      if (R.number(k) && (k >= 60 || k <= 19)) { const p = at(k, -0.9), c = R.cell(T, k, 'low'); P.stand(c, p.x, p.y, 0.045, R.az(p.nx, p.ny)); c.pitch(-PI / 2); P.label(T, c, 0, 0, 0, 1.5, 0.7, ROMAN(R.number(k)), { col: '#5b5347', px: 80, size: 0.5 }); c.pop(); }
    }
    // five of the stones that marked the edge of the pavement, on the east side
    for (let i = 0; i < 5; i++) { const p = at(20.6 + i * 0.52, -17.0), b = R.cell(T, 21, 'low'); P.stand(b, p.x, p.y, 0, R.az(p.nx, p.ny)); R.trav(b, 0.9); b.push(); b.pitch(-0.03 + 0.02 * i); b.box(-0.42, -0.1, -0.32, 0.42, 1.55, 0.32, 'yY'); b.taper(-0.42, 1.55, -0.32, 0.42, 1.8 - 0.05 * i, 0.32, 0.12, 0.12, 'y'); b.pop(); b.pop(); [[-0.5, -0.4, 0.5, -0.4], [-0.5, 0.4, 0.5, 0.4], [-0.5, -0.4, -0.5, 0.4], [0.5, -0.4, 0.5, 0.4]].forEach(q => T.solidWalls.push([p.x + q[0], p.y + q[1], p.x + q[2], p.y + q[3], -1, 1.6])); }
  }
  X.push(T => { ground(T); for (let k = 24; k <= 56; k++) { bay(T, k); behind(T, k); } for (let k = 0; k < 80; k++) third(T, k); supports(T); });
})(typeof self !== 'undefined' ? self : this);
