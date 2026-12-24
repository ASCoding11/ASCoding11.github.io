/*
 * Explore, Statue of Liberty: up inside her (see explore/ in README.md): the little room in the crown, behind its
 * twenty-five windows, and the balcony round the torch. Both are reached from the doors of the pedestal (lifts in place.js).
 * Runs in the Web Worker after landmarks.js.
 *
 * The room is drawn only while you are in it, and the top of her head only while you are not (live() in place.js), so that
 * nothing of her stands in the way of the view but what really does: the tablet, the arm and the rays.
 * Metres to the right of someone facing her (x), up from her heel (y), and towards them (z).
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, P = EX.parts, K = G.ASKit, PI = Math.PI, RAD = PI / 180, { CX, CY, DEG, HEEL, F, line } = L.LI;
  const X = L.extra = L.extra || [];
  const set = (b, key, r, g, c) => { b.set(key); if (g === undefined) b.tint(r); else b.tint(r, g, c); };
  const FL = 31.40, C = [0.3, 1.35], RX = 1.66, RZ = 1.72, TOP = 2.16, WELL = [0.3, -0.42, 0.62];      // the floor, the middle of the front half of the room, its size, where its walls end, and the hole the stair comes up through
  Object.assign(L.LI, { CROWN: { FL, C, RX, RZ, WELL }, TORCH: [-4.74, 6.53, 41.14] });
  // a copper skin that has gone brown indoors, held out by flat iron straps
  const skin = (b, v) => set(b, 'bronze', 1.22 * v, 0.92 * v, 0.72 * v), cream = (b, v) => set(b, 'panel', 0.80 * (v || 1), 0.77 * (v || 1), 0.68 * (v || 1)), strap = (b, v) => set(b, 'steel', 0.86 * (v || 1)), dark = b => set(b, 'iron', 0.8);

  X.push(T => {
    const cell = T.cells['front:crown'] = { w: new EX.Walls(), b: new K.Builder(T.detail), far: true }, b = cell.b, R = K.RNG(25), D = T.detail; P.stand(b, CX, CY, HEEL, DEG);
    // round the room by angle: 0 is straight out through the front, 90 to the right of someone facing her. d: further out, or in
    const ZB = -0.3, RB = 1.05, at = (a, d) => { d = d || 0; const s = Math.sin(a * RAD), c = Math.cos(a * RAD); return [C[0] + (RX + d) * s, c >= -1e-9 ? C[1] + (RZ + d) * c : ZB + (RB + d) * c]; };
    // a piece of the lining between two directions (a before c), from height y0 to y1, facing in
    const sheet = (a, c, y0, y1, d, z0, z1) => { const p = at(a, d), q = at(c, d); b.quad(q[0], FL + (z0 === undefined ? y0 : z0), q[1], p[0], FL + y0, p[1], p[0], FL + y1, p[1], q[0], FL + (z1 === undefined ? y1 : z1), q[1]); };
    const rod = (p, q, r) => { const u = q.map((v, i) => v - p[i]), l = Math.hypot(...u), w = u.map(v => v / l), t = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n = [w[1] * t[2] - w[2] * t[1], w[2] * t[0] - w[0] * t[2], w[0] * t[1] - w[1] * t[0]], nl = Math.hypot(...n), e = n.map(v => v / nl), f = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]], m = D > 0 ? 6 : 4, o = i => { const g = i / m * 2 * PI, c = Math.cos(g) * r, s = Math.sin(g) * r; return [e[0] * c + f[0] * s, e[1] * c + f[1] * s, e[2] * c + f[2] * s]; }; for (let i = 0; i < m; i++) { const a = o(i), c = o(i + 1); b.quad(p[0] + a[0], p[1] + a[1], p[2] + a[2], p[0] + c[0], p[1] + c[1], p[2] + c[2], q[0] + c[0], q[1] + c[1], q[2] + c[2], q[0] + a[0], q[1] + a[1], q[2] + a[2]); } };

    /* the windows */
    const N = 25, A0 = 86, st = 2 * A0 / N, sill = a => 1.02 + 0.10 * Math.cos(a * RAD), HH = 0.70, dp = 0.17, n = D > 0 ? 6 : 3;
    for (let i = 0; i < N; i++) {
      const a = -A0 + st * i, c = a + st, m = (a + c) / 2, e = st * 0.385, o0 = m - e, o1 = m + e, s = sill(m), t = s + HH, v = 0.9 + 0.16 * R(), ar = 0.07; skin(b, v); sheet(a, c, 0, s - 0.05); cream(b, 1.02); sheet(a, c, s - 0.05, s, -0.012); cream(b); sheet(a, o0, s, TOP); sheet(o1, c, s, TOP);
      const y = u => t - ar + ar * Math.sqrt(Math.max(0, 1 - u * u)); for (let k = 0; k < n; k++) { const u0 = -1 + 2 * k / n, u1 = -1 + 2 * (k + 1) / n, p0 = m + u0 * e, p1 = m + u1 * e; cream(b); sheet(p0, p1, y(u0), TOP, 0, y(u1), TOP); const A = at(p0), B = at(p1), A2 = at(p0, dp), B2 = at(p1, dp); cream(b, 0.8); b.quad(A[0], FL + y(u0), A[1], B[0], FL + y(u1), B[1], B2[0], FL + y(u1), B2[1], A2[0], FL + y(u0), A2[1]); }
      const P0 = at(o0), P1 = at(o1), Q0 = at(o0, dp), Q1 = at(o1, dp), h = t - ar; cream(b, 0.86); b.quad(Q0[0], FL + s, Q0[1], P0[0], FL + s, P0[1], P0[0], FL + h, P0[1], Q0[0], FL + h, Q0[1]); b.quad(P1[0], FL + s, P1[1], Q1[0], FL + s, Q1[1], Q1[0], FL + h, Q1[1], P1[0], FL + h, P1[1]); cream(b, 0.95); b.quad(Q0[0], FL + s, Q0[1], Q1[0], FL + s, Q1[1], P1[0], FL + s, P1[1], P0[0], FL + s, P0[1]);
    }
    /* the walls behind, the ceiling and its ribs */
    const PR = []; for (let a = -180; a < -90; a += 15) PR.push([a, at(a)]); PR.push([-90, [C[0] - RX, ZB]]); PR.push([-90, at(-90)]); for (let i = 0; i <= N; i++) PR.push([-A0 + st * i, at(-A0 + st * i)]); PR.push([90, at(90)]); PR.push([90, [C[0] + RX, ZB]]); for (let a = 105; a <= 180; a += 15) PR.push([a, at(a)]);
    const mid = [C[0], 0.86]; let run = 0;
    for (let i = 1; i < PR.length; i++) {
      const p = PR[i - 1][1], q = PR[i][1], win = PR[i - 1][0] >= -A0 - 0.01 && PR[i][0] <= A0 + 0.01, l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.01) continue;
      if (!win) { skin(b, 0.88 + 0.2 * R()); b.quad(q[0], FL, q[1], p[0], FL, p[1], p[0], FL + TOP, p[1], q[0], FL + TOP, q[1]); strap(b, 0.8); const nx = (mid[0] - p[0]), nz = (mid[1] - p[1]), nl = Math.hypot(nx, nz), e = 0.03 / nl; b.quad(p[0] + nx * e + (q[0] - p[0]) / l * 0.045, FL, p[1] + nz * e + (q[1] - p[1]) / l * 0.045, p[0] + nx * e - (q[0] - p[0]) / l * 0.045, FL, p[1] + nz * e - (q[1] - p[1]) / l * 0.045, p[0] + nx * e - (q[0] - p[0]) / l * 0.045, FL + TOP, p[1] + nz * e - (q[1] - p[1]) / l * 0.045, p[0] + nx * e + (q[0] - p[0]) / l * 0.045, FL + TOP, p[1] + nz * e + (q[1] - p[1]) / l * 0.045); }
      const M = 6, sc = k => Math.cos(k / M * PI / 2), up = k => TOP + 0.66 * Math.sin(k / M * PI / 2), pt = (w, k, f) => [mid[0] + (w[0] - mid[0]) * sc(k) * f, FL + up(k) - (1 - f) * 1.2, mid[1] + (w[1] - mid[1]) * sc(k) * f];
      for (let k = 0; k < M; k++) { skin(b, 0.92 + 0.12 * R()); if (k < M - 1) b.quad(...pt(q, k, 1), ...pt(p, k, 1), ...pt(p, k + 1, 1), ...pt(q, k + 1, 1)); else b.tri(...pt(q, k, 1), ...pt(p, k, 1), mid[0], FL + up(M), mid[1]); if (win ? i % 3 === 0 : true) { strap(b, 0.75); const w = 0.12 / l, p2 = [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w], p1 = [p[0] - (q[0] - p[0]) * w, p[1] - (q[1] - p[1]) * w]; b.quad(...pt(p2, k, 0.975), ...pt(p1, k, 0.975), ...pt(p1, k + 1, 0.975), ...pt(p2, k + 1, 0.975)); } }
      strap(b, 0.7); const g = w => [w[0] + (mid[0] - w[0]) * 0.018, w[1] + (mid[1] - w[1]) * 0.018], a = g(p), c = g(q); b.quad(c[0], FL + TOP - 0.07, c[1], a[0], FL + TOP - 0.07, a[1], a[0], FL + TOP + 0.02, a[1], c[0], FL + TOP + 0.02, c[1]); run += l;
    }
    // a rail under the windows for leaning on
    strap(b, 1.05); for (let a = -84; a < 84; a += 7) { const y = q => FL + sill(q) - 0.10, p = at(a, -0.09), q = at(a + 7, -0.09); rod([p[0], y(a), p[1]], [q[0], y(a + 7), q[1]], 0.018); if ((a + 84) % 28 === 0) { const w = at(a, 0); rod([p[0], y(a), p[1]], [w[0], y(a), w[1]], 0.012); } }

    /* the floor, and the stair that winds up into it */
    const [wx, wz, wr] = WELL, ring = (r, m) => Array.from({ length: m }, (_, i) => [wx + r * Math.sin(i / m * 2 * PI), wz + r * Math.cos(i / m * 2 * PI)]), fl = PR.filter((q, i) => !i || Math.hypot(q[1][0] - PR[i - 1][1][0], q[1][1] - PR[i - 1][1][1]) > 0.01).map(q => q[1]).slice(1);
    set(b, 'steel', 0.42, 0.42, 0.40); b.push(); b.pitch(-PI / 2); b.extrude(fl.map(p => [p[0], -p[1]]), [ring(wr, 20).map(p => [p[0], -p[1]])], FL - 0.04, FL, { sides: false, holes: false }); b.pop();
    for (let i = 0; i < 20; i++) { const g = k => [wx + wr * Math.sin(k / 20 * 2 * PI), wz + wr * Math.cos(k / 20 * 2 * PI)], p = g(i), q = g(i + 1); for (let k = 0; k < 4; k++) { skin(b, 0.62 - k * 0.14); b.quad(q[0], FL - 1.6 * (k + 1), q[1], p[0], FL - 1.6 * (k + 1), p[1], p[0], FL - 1.6 * k, p[1], q[0], FL - 1.6 * k, q[1]); } dark(b); b.tint(0.05); b.tri(wx, FL - 6.4, wz, p[0], FL - 6.4, p[1], q[0], FL - 6.4, q[1]); }
    dark(b); rod([wx, FL - 6.3, wz], [wx, FL + 1.05, wz], 0.05); for (let k = 0; k < 30; k++) { const t0 = (20 - k * 21) * RAD, t1 = t0 + 24 * RAD, y = FL - 0.20 * k - 0.02, g = (t, r) => [wx + r * Math.sin(t), wz + r * Math.cos(t)], a = g(t0, 0.05), c = g(t0, 0.58), e = g(t1, 0.58), f = g(t1, 0.05); set(b, 'steel', 0.5 - 0.012 * k); b.quad(a[0], y, a[1], c[0], y, c[1], e[0], y, e[1], f[0], y, f[1]); b.quad(f[0], y - 0.035, f[1], e[0], y - 0.035, e[1], c[0], y - 0.035, c[1], a[0], y - 0.035, a[1]); b.quad(e[0], y - 0.035, e[1], f[0], y - 0.035, f[1], f[0], y, f[1], e[0], y, e[1]); if (k) { dark(b); const h = g(t0 + 0.2, 0.56), h2 = g(t0 + 0.2 + 21 * RAD, 0.56); rod([h[0], y, h[1]], [h[0], y + 0.88, h[1]], 0.009); rod([h[0], y + 0.88, h[1]], [h2[0], y + 1.08, h2[1]], 0.014); } }
    strap(b, 1); for (let t = 45; t < 315; t += 30) { const g = q => [wx + (wr + 0.03) * Math.sin(q * RAD), wz + (wr + 0.03) * Math.cos(q * RAD)], p = g(t), q = g(t + 30); for (const y of [0.52, 1.0]) rod([p[0], FL + y, p[1]], [q[0], FL + y, q[1]], 0.016); rod([p[0], FL, p[1]], [p[0], FL + 1.0, p[1]], 0.016); if (t === 285) rod([q[0], FL, q[1]], [q[0], FL + 1.0, q[1]], 0.016); }

    /* what shows from outside: dark glass behind the openings, with the light of the room in it after dusk */
    const g = T.cells['front:head'].b; P.stand(g, CX, CY, HEEL, DEG); set(g, 'pane', 0.5, 0.46, 0.4); const o = (a, v) => { const r = 2.0 + 0.16 * (v + 0.4) - 0.17, w = 1.08 * r * Math.cos(a * RAD), c = Math.cos(33 * RAD), s = Math.sin(33 * RAD); return [0.3 + 0.94 * r * Math.sin(a * RAD), 32.54 + v * c + w * s, 1.2 - v * s + w * c]; }; for (let a = -92; a < 92; a += 8) g.quad(...o(a, -1.02), ...o(a + 8, -1.02), ...o(a + 8, -0.36), ...o(a, -0.36)); g.pop();
    b.pop();

    /* where you can stand */
    const top = HEEL + FL; T.decks.push({ p: [fl.map(p => F(...p))], h: top }); const lo = top - 1.5, hi = top + 3; for (let a = -90; a < 90; a += 15) line(T, at(a), at(a + 15), lo, hi); for (const s of [-1, 1]) line(T, [C[0] + s * RX, C[1]], [C[0] + s * RX, 0], lo, hi); line(T, [C[0] - RX, 0.24], [C[0] + RX, 0.24], lo, hi);
    { const [x, z, y] = L.LI.TORCH, q = F(x, z); T.decks.push([q[0], q[1], 1.9, HEEL + y]); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, c = (i + 1) / 16 * 2 * PI, g = (t, r) => [x + r * Math.sin(t), z + r * Math.cos(t)]; line(T, g(a, 1.92), g(c, 1.92), HEEL + y - 1.5, HEEL + y + 3); line(T, g(a, 1.04), g(c, 1.04), HEEL + y - 1.5, HEEL + y + 3); } }

    /* the date on her tablet, in the letters of the original: the fourth of July 1776 */
    { const f = (i, j, k) => { const m = b.m, s = P.stand(b, CX, CY, HEEL, DEG).m, r = [s[0] * i + s[1] * j + s[2] * k, s[4] * i + s[5] * j + s[6] * k, s[8] * i + s[9] * j + s[10] * k], o2 = [s[3], s[7], s[11]]; b.pop(); return [r, o2]; }, V = (a, c) => a.map((v, i) => v - c[i]), nm = v => v.map(k => k / Math.hypot(...v)), Tb = [[0.318, 1.225, -0.040], [0.452, 1.150, 0.105], [0.272, 0.842, 0.115], [0.138, 0.917, -0.030]], c = [0, 1, 2].map(i => (Tb[0][i] + Tb[1][i] + Tb[2][i] + Tb[3][i]) / 4 * 20), x = nm(V(Tb[1], Tb[0])); let y = V(Tb[0], Tb[3]); const d = x[0] * y[0] + x[1] * y[1] + x[2] * y[2]; y = nm(y.map((v, i) => v - x[i] * d)); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], p = c.map((v, i) => v + z[i] * 0.235), [w, o2] = f(...p); T.labels = T.labels || []; T.labels.push({ t: ['JULY', 'IV', 'MDCC', 'LXXVI'], at: w.map((v, i) => v + o2[i]), r: f(...x)[0], u: f(...y)[0], w: 3.5, h: 6.4, px: 52, size: 0.98, lead: 1.5, gap: 0.06, col: 'rgba(18,44,38,.82)', font: '700 100px Cinzel, "Trajan Pro", Optima, Georgia, serif' }); }
  });
})(typeof self !== 'undefined' ? self : this);
