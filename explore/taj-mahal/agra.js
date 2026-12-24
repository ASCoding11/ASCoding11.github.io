/*
 * Explore, the Taj Mahal: what you see from it (see explore/ in README.md): Agra Fort two kilometres up the river, where Shah Jahan spent
 * his last years looking this way, the great mosque behind it, the little marble tomb called Itimad-ud-Daulah, and the Moonlight Garden
 * on the far bank. Runs in the Web Worker after garden.js. The far buildings are only shapes, with the right outline from here.
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, P = EX.parts, K = G.ASKit, X = L.extra, J = L.TAJ, PI = Math.PI, TAU = PI * 2, { white, red, arch, rect } = J;
  const FORT = [[-1766, 194], [-1765, 312], [-1803, 312], [-1812, 331], [-1817, 444], [-1810, 462], [-1776, 473], [-1782, 482], [-1801, 478], [-1807, 546], [-1816, 553], [-1845, 664], [-1854, 799], [-1865, 850], [-1862, 903], [-1907, 898], [-1917, 931], [-1937, 921], [-2042, 944], [-2058, 926], [-2150, 883], [-2176, 867], [-2245, 818], [-2269, 816], [-2267, 795], [-2316, 738], [-2339, 733], [-2337, 647], [-2358, 647], [-2359, 662], [-2372, 670], [-2400, 650], [-2392, 626], [-2402, 547], [-2350, 542], [-2363, 465], [-2341, 458], [-2287, 386], [-2287, 364], [-2261, 360], [-2177, 316], [-2163, 287], [-2108, 271], [-1982, 148], [-1922, 162], [-1896, 174], [-1812, 171], [-1805, 197]];

  X.push(T => {
    const b = J.cell(T, 'far:fort', true), dome = (x, y, z, r, h, paint) => { b.push(); b.move(x, z, -y); J.onion(b, { r, h: h || r * 1.55, paint: paint || white, seg: 16, steps: 10, finial: r * 0.6 }); b.pop(); };
    // the walls: twenty metres of red sandstone, with round bastions and battlements
    const R = FORT.slice(), top = 25, base = -4; let A = 0; R.forEach((p, i) => { const q = R[(i + 1) % R.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) R.reverse(); red(b, 0.92);
    R.forEach((p, i) => { const q = R[(i + 1) % R.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [u[1], -u[0]], at = (s, o) => [p[0] + u[0] * s + n[0] * o, p[1] + u[1] * s + n[1] * o]; b.quad(p[0], base, -p[1], q[0], base, -q[1], q[0], top - 2, -q[1], p[0], top - 2, -p[1]); const m = Math.max(1, Math.round(l / 4.2)); for (let k = 0; k < m; k++) { const a = at((k + 0.12) * l / m, 0), c = at((k + 0.88) * l / m, 0); b.quad(a[0], top - 2, -a[1], c[0], top - 2, -c[1], c[0], top, -c[1], a[0], top, -a[1]); } const o = Math.floor(l / 62); for (let k = 0; k <= o; k++) { const c = at((k + 0.5) * l / (o + 1), 0); if (l < 26) continue; b.push(); b.move(c[0], 0, -c[1]); b.lathe([[7.2, base], [6.6, top + 1.5]], 14); b.lathe([[6.6, top + 1.5], [6.0, top + 1.5], [6.0, top - 1]], 14, true); b.pop(); } });
    b.set('redfield').tint(0.8, 0.8, 0.7); b.push(); b.move(0, 18.5, 0); b.pitch(-PI / 2); b.extrude(R.map(q => q.slice()), [], -0.5, 0, { sides: false }); b.pop();
    // the palaces along its river side
    const hall = (x, y, w, d, z, h, n, paint, deg) => { P.stand(b, x, y, z, deg === undefined ? 90 : deg); for (const f of [0, PI]) { b.push(); b.turn(f); b.move(0, 0, d / 2); paint(b); const s = w / n; b.extrude(rect(-w / 2, 0, w / 2, h), Array.from({ length: n }, (_, i) => K.openingPts(arch(s * 0.66, h * 0.74, -w / 2 + s * (i + 0.5), 0), 4)), -0.7, 0, { sides: false }); J.eaveRun(b, -w / 2 - 1, w / 2 + 1, h * 0.92, 1.6, 0.4); b.pop(); } paint(b); b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, 'yzZ'); b.box(-w / 2, 0, -d * 0.2, w / 2, h - 0.2, d * 0.2, 'yxX'); b.pop(); };
    red(b, 0.95); P.stand(b, -1861, 313, 18, 90); b.box(-37, 0, -32, 37, 15, 32, 'y'); for (const x of [-33, 33]) for (const z of [-28, 28]) { b.push(); b.move(x, 15, z); J.chhatri(b, 3.2, 4, { paint: red, dome: { r: 3.1, h: 4, paint: red, lotus: 0, finial: 1.5 } }); b.pop(); } b.pop();
    hall(-1838, 395, 34, 18, 22, 8, 5, white); hall(-1838, 372, 12, 10, 22, 7, 3, white); hall(-1838, 419, 12, 10, 22, 7, 3, white); for (const y of [372, 419]) { b.push(); b.move(-1838, 29, -y); b.set('gold').tint(0.8, 0.7, 0.5); b.lathe([[5.5, 0], [4.6, 1.8], [2.4, 3.2], [0.02, 3.8]], 12); b.pop(); } hall(-1935, 451, 61, 23, 19, 11, 9, q => q.set('stucco').tint(0.95, 0.92, 0.86), 180);
    b.push(); b.move(-1822, 12, -478); white(b); b.prism(8, 7, 7, 0, 20, PI / 8, 'y'); b.move(0, 20, 0); J.chhatri(b, 5.2, 5, { dome: { r: 4.8, h: 5.6, lotus: 0, finial: 2.5 } }); b.pop();      // the marble tower where he is said to have died
    white(b); b.push(); b.move(-1985, 0, -590); b.box(-24, 18, -36, 24, 31, 36, 'y'); b.pop(); [-22, 0, 22].forEach((d, i) => dome(-1990, 590 + d, 33, i === 1 ? 8.2 : 6.6)); for (const [x, y] of [[-1961, 555], [-1961, 625], [-2009, 555], [-2009, 625]]) { b.push(); b.move(x, 31, -y); J.chhatri(b, 2.4, 3, { dome: { r: 2.3, h: 3, lotus: 0, finial: 1.2 } }); b.pop(); }
    // the Friday mosque in the town, its domes banded in zigzag
    red(b, 0.98); b.push(); b.move(-2568, 0, -795); b.turn(0.05); b.box(-15, 8, -20, 15, 27, 20, 'y'); b.box(-13, 8, -44, 13, 22, 44, 'y'); b.pop(); [-27, 0, 27].forEach((d, i) => dome(-2572, 795 + d, i === 1 ? 29 : 24, i === 1 ? 10 : 7.6, 0, q => q.set('agra').tint(1.2, 1.12, 1.05)));
    // Itimad-ud-Daulah, up the far bank: a white box with a round tower at each corner
    red(b); b.push(); b.move(-1099, 0, -1983); b.box(-23, -2, -23, 23, 6, 23, 'y'); white(b, 0.95); b.box(-10.5, 6, -10.5, 10.5, 13, 10.5, 'y'); for (const x of [-10.5, 10.5]) for (const z of [-10.5, 10.5]) { b.push(); b.move(x, 6, z); white(b); b.prism(8, 2.6, 2.4, 0, 9, PI / 8, 'y'); b.move(0, 9, 0); J.chhatri(b, 1.9, 2.6, { dome: { r: 1.9, h: 2.2, lotus: 0, finial: 1.0 } }); b.pop(); } white(b); b.taper(-4.6, 13, -4.6, 4.6, 17.5, 4.6, 0.4, 0.4); b.pop();
  });

  /* ---------- the Moonlight Garden, straight across the river ---------- */
  X.push(T => {
    const b = J.cell(T, 'mehtab'), z = T.ground(0, 392), W = T.solidWalls, x = 0, y = 392, N = 8, r = 13.5, brick = q => q.set('brick').tint(0.95, 0.86, 0.78), g = (u, v) => T.ground(u, v);
    // the great eight-sided pool that once held the tomb's reflection, dry now, its brick edge uncovered in the 1990s
    b.push(); b.move(x, z, -y); for (const [a, c, h] of [[r, r - 0.9, 0.42], [r + 3.2, r + 2.5, 0.22]]) { brick(b); for (let i = 0; i < N; i++) { const p = (i + 0.5) / N * TAU, q = (i + 1.5) / N * TAU, V = (R, t, Y) => [Math.sin(t) * R, Y, Math.cos(t) * R]; b.quad(...V(a, p, -0.8), ...V(a, q, -0.8), ...V(a, q, h), ...V(a, p, h)); b.quad(...V(c, q, -0.8), ...V(c, p, -0.8), ...V(c, p, h), ...V(c, q, h)); b.quad(...V(a, p, h), ...V(a, q, h), ...V(c, q, h), ...V(c, p, h)); } } b.pop();
    // the one corner tower still standing
    const t = J.cell(T, 'tower:6'), tx = 145, ty = 379, tz = g(tx, ty); t.push(); t.move(tx, tz, -ty); J.tower(T, t, 4.6, [-1.5, 0.7, 6.4, 11.6], { solid: 1 }); t.pop(); J.oct(4.8).forEach((p, k, o) => { const q = o[(k + 1) % 8]; W.push([tx + p[0], ty + p[1], tx + q[0], ty + q[1], tz - 2, tz + 13]); });
    // a low wall along the river side
    brick(b); for (let i = 0; i < 28; i++) { const a = -140 + i * 10, h = Math.max(g(a, 346), g(a + 10, 346)); b.box(a, h - 2.5, -346.4, a + 10, h + 0.55, -345.8, 'y'); } W.push([-140, 346, 140, 346, -20, z + 1.8]);
    // two rowing boats drawn up on the sand
    for (const [bx, by, deg] of [[-62, 84.5, 70], [-55, 83.5, 82]]) { P.stand(b, bx, by, T.ground(bx, by) - 0.12, deg); b.set('wood').tint(0.55, 0.42, 0.32); const S = [], n = 10; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, w = 0.78 * Math.pow(1 - Math.pow(Math.abs(u), 2.6), 0.6) + 0.03, l = u * 3.1, up = 0.35 * u * u; S.push([[-w, 0.62 + up, l], [-w * 0.72, 0.12 + up * 0.7, l], [0, 0.0 + up * 0.6, l], [w * 0.72, 0.12 + up * 0.7, l], [w, 0.62 + up, l]]); } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { b.quad(...S[i][k], ...S[i + 1][k], ...S[i + 1][k + 1], ...S[i][k + 1]); b.quad(...S[i][k + 1], ...S[i + 1][k + 1], ...S[i + 1][k], ...S[i][k]); } for (const l of [-1.4, 0, 1.4]) b.box(-0.68, 0.42, l - 0.13, 0.68, 0.47, l + 0.13); b.pop(); }
  });
})(typeof self !== 'undefined' ? self : this);
