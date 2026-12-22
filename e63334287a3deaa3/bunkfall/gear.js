/*
 * What the sleepers of Bed Battles hold: blades, picks, axes, shears, the bow, the pillow and the things you throw or eat,
 * and the small pictures of them in the HUD and the shop (drawn once from the same models). Drawing only.
 *   const GR = BBGear({ THREE, MK, TEAMS, SL, IS, hi, env, renderer })
 *   GR.geo(name, tier, team)     geometry: 'blade' | 'pick' | 'axe' (tier 0 wood, 1 flint, 2 steel, 3 moonstone), 'shears',
 *                                'bow', 'pillow', 'bun', 'ember', 'seed', 'arrow'
 *   GR.mat(name, team)           its material
 *   GR.icon(name, tier, team)    '<svg>...' with the picture in it ('vest' too: the armor of that tier)
 * A tool stands up the y axis with the hand at the origin and its working side toward -z, where the figure faces. The bow
 * stands in the x-y plane: grip at the origin, string tips at x = 0.24, y = +-0.3 (itemMesh in index.html strings it).
 */
(function () {
  'use strict';
  window.BBGear = function (X) {
    const { THREE, MK, TEAMS, SL, IS, hi, env, renderer } = X, PI = Math.PI, TAU = PI * 2, { lerp, clamp } = MK;
    const P = (g, c, o) => MK.paint(g, c, o || { r: 0.8 }), M = (r, m, e) => ({ r, m: hi ? m : 0, e: e || 0 }), STEEL = M(0.2, 0.15, 0.16), CREAM = '#fff4e2', WOOD = '#b07a49', WOODD = '#7d4f2f', HIDE = '#6b4030', BRASS = '#eab54e';
    const flat = (g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
    const once = (() => { const C = {}; return (k, f) => C[k] || (C[k] = f()); })();
    const grain = (x, y, z) => MK.mix(WOOD, WOODD, 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 3 + Math.sin(y * 21) * 1.4)));
    // a bar with crisp faces along a path in the y-z plane. st: [y, z, half thickness (x), half width (across the path)];
    // sec: the outline of its cross-section, [across x, across the path], each from -1 to 1
    function bar(st, sec, col, o) {
      const pos = [], n = sec.length, V = st.map(([y, z, a, b], i) => { const p = st[Math.max(0, i - 1)], q = st[Math.min(st.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ty = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l; return sec.map(([u, v]) => [u * a, y - v * b * tz, z + v * b * ty]); });
      const tri = (a, b, c) => pos.push(...a, ...b, ...c);
      for (let i = 0; i < V.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; tri(V[i][j], V[i][k], V[i + 1][k]); tri(V[i][j], V[i + 1][k], V[i + 1][j]); }
      for (const [r, f] of [[V[0], 1], [V[V.length - 1], 0]]) for (let j = 1; j < n - 1; j++) if (f) tri(r[0], r[j + 1], r[j]); else tri(r[0], r[j], r[j + 1]);
      let vol = 0; for (let i = 0; i < pos.length; i += 9) vol += pos[i] * (pos[i + 4] * pos[i + 8] - pos[i + 5] * pos[i + 7]) - pos[i + 1] * (pos[i + 3] * pos[i + 8] - pos[i + 5] * pos[i + 6]) + pos[i + 2] * (pos[i + 3] * pos[i + 7] - pos[i + 4] * pos[i + 6]);
      if (vol < 0) for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return P(g, col, o);
    }
    const DIAMOND = [[0, 1], [1, 0.12], [1, -0.12], [0, -1], [-1, -0.12], [-1, 0.12]], FULLER = [[0, 1], [1, 0.5], [0.5, 0.2], [0.5, -0.2], [1, -0.5], [0, -1], [-1, -0.5], [-0.5, -0.2], [-0.5, 0.2], [-1, 0.5]], ROUND = [[0.55, 1], [1, 0.6], [1, -0.6], [0.55, -1], [-0.55, -1], [-1, -0.6], [-1, 0.6], [-0.55, 1]], CHIP = [[0, 1], [0.8, 0.45], [1, -0.2], [0, -1], [-0.85, -0.5], [-1, 0.15]];
    const join = (L) => { for (const g of L) for (const a of ['uv']) if (g.attributes[a]) g.deleteAttribute(a); return MK.join(L); };
    // leather or cord wound round a handle
    const wrap = (y0, y1, r, n, c) => { const p = []; for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = a + (y1 - y0) / n; p.push([r * 0.9, a], [r, a + (b - a) * 0.25], [r, a + (b - a) * 0.75], [r * 0.9, b]); } return P(MK.turn([[0, y0], ...p, [0, y1]], hi ? 12 : 7), (x, y, z) => MK.mix(c, '#2c1a1c', Math.hypot(x, z) < r * 0.95 ? 0.5 : 0), { r: 0.85 }); };
    const stick = (y0, y1, r) => P(MK.turn([[0, y0], [r * 0.8, y0], [r * 1.12, y0 + 0.02], [r * 1.05, y0 + 0.05], [r * 0.92, lerp(y0, y1, 0.5)], [r, y1 - 0.02], [r * 0.7, y1], [0, y1]], hi ? 12 : 7), grain, { r: 0.65 });
    const moonCol = (y0, y1) => (x, y) => MK.mix('#38b9ad', '#d9fff9', clamp((y - y0) / (y1 - y0), 0, 1) * 0.8 + 0.1), MOON = { r: 0.12, m: 0, e: 0.4 };
    const chip = (c, d) => { const R = MK.rand(8); return (x, y, z, nx, ny, nz) => MK.mix(c, d, clamp(0.5 + nx * 0.2 - ny * 0.3 + Math.sin(nx * 31 + nz * 17 + y * 9) * 0.35 + R() * 0.05, 0, 1)); };
    const crescent = (r, w) => { const o = [], m = 10; for (let i = 0; i <= m; i++) { const a = PI + PI * i / m; o.push([Math.cos(a) * r, Math.sin(a) * r * 0.8]); } for (let i = m; i >= 0; i--) { const a = PI + PI * i / m; o.push([Math.cos(a) * r * 0.97, Math.sin(a) * (r * 0.8 - w * Math.sin(PI * i / m))]); } return o; };

    const MAKE = {
      blade(t) {
        const G = [];
        if (t === 0) { // a practice sword whittled from a plank
          G.push(bar([[0.09, 0, 0.026, 0.042], [0.5, 0, 0.022, 0.044], [0.57, 0, 0.018, 0.034], [0.61, 0, 0.01, 0.014]], ROUND, (x, y, z) => MK.mix('#d2a063', '#a5723f', 0.35 + 0.35 * Math.sin(z * 90 + Math.sin(y * 17) * 1.5) + (Math.abs(z) > 0.034 ? -0.2 : 0)), { r: 0.7 }), wrap(-0.075, 0.075, 0.026, 6, '#c9b187'), P(MK.at(MK.cube(0.05, 0.036, 0.2, 0.012), 0, 0.09, 0), grain, { r: 0.65 }), P(MK.at(MK.ball(0.034, 0.032, 0.034, hi ? 12 : 7), 0, -0.095, 0), grain, { r: 0.6 }));
          for (const s of [-1, 1]) G.push(P(MK.at(MK.cube(0.054, 0.05, 0.016, 0.006), 0, 0.09, s * 0.05), '#c9b187'));
        } else if (t === 1) { // knapped flint bound to a wooden haft
          G.push(bar([[0.06, 0, 0.018, 0.028], [0.13, -0.004, 0.026, 0.052], [0.21, 0.003, 0.025, 0.045], [0.3, -0.006, 0.026, 0.052], [0.39, 0.004, 0.022, 0.044], [0.47, -0.002, 0.02, 0.043], [0.54, 0.004, 0.015, 0.03], [0.62, 0, 0.004, 0.004]], CHIP, chip('#8d8c98', '#4e4c5c'), { r: 0.45 }), wrap(-0.075, 0.055, 0.027, 5, HIDE), wrap(0.055, 0.135, 0.038, 4, '#c9b187'), P(MK.at(MK.ball(0.034, 0.03, 0.034, hi ? 12 : 7), 0, -0.095, 0), grain));
        } else if (t === 2) { // steel, with a groove down the middle and a brass guard
          G.push(bar([[0.09, 0, 0.018, 0.044], [0.13, 0, 0.02, 0.048], [0.47, 0, 0.017, 0.042], [0.55, 0, 0.012, 0.031], [0.63, 0, 0.002, 0.003]], FULLER, (x, y, z, nx) => MK.mix('#c4d0e6', '#ffffff', Math.abs(z) > 0.02 ? 0.85 : 0.1), STEEL), wrap(-0.07, 0.07, 0.025, 6, HIDE), P(MK.at(MK.box(0.056, 0.036, 0.13, 0.014, 1), 0, 0.088, 0), BRASS, M(0.3, 0.25, 0.05)), P(MK.at(MK.ball(0.036, 0.036, 0.036, hi ? 14 : 7), 0, -0.095, 0), BRASS, M(0.28, 0.25, 0.05)), P(MK.at(MK.ball(0.018, 0.018, 0.018, 8), 0.024, -0.095, 0), '#d8503f', { r: 0.2 }), P(MK.at(MK.ball(0.018, 0.018, 0.018, 8), -0.024, -0.095, 0), '#d8503f', { r: 0.2 }));
          for (const s of [-1, 1]) G.push(P(MK.tube([[0, 0.088, s * 0.05], [0, 0.096, s * 0.09], [0, 0.125, s * 0.118]], [0.017, 0.015, 0.012], hi ? 8 : 5), BRASS, M(0.3, 0.25, 0.05)), P(MK.at(MK.ball(0.019, 0.019, 0.019, hi ? 10 : 6), 0, 0.13, s * 0.12), BRASS, M(0.28, 0.25, 0.05)));
        } else { // moonstone grown to a point, held in a silver crescent
          G.push(bar([[0.08, 0, 0.024, 0.034], [0.15, 0, 0.026, 0.056], [0.27, 0, 0.022, 0.043], [0.47, 0, 0.02, 0.05], [0.64, 0, 0.002, 0.003]], DIAMOND, moonCol(0.05, 0.62), MOON), wrap(-0.07, 0.065, 0.025, 6, '#3f3a78'), P(MK.at(MK.slab(crescent(0.125, 0.06), 0.042, 0.008), 0, 0.17, 0, 0, PI / 2), '#e4e6f6', M(0.25, 0.15, 0.1)), P(MK.at(flat(MK.blob(6, 4, (d) => [d[0] * 0.034, d[1] * 0.044, d[2] * 0.034])), 0, -0.1, 0), '#a5fff1', MOON));
          for (const [y, z, h] of [[0.17, 0.05, 0.07], [0.2, -0.047, 0.05]]) G.push(P(MK.at(flat(MK.turn([[0, 0], [0.014, 0.005], [0.012, h * 0.6], [0, h]], 5)), 0, y, z, z > 0 ? 0.5 : -0.5), '#c9fff7', MOON));
        }
        return join(G);
      },
      pick(t) {
        const G = [stick(-0.17, 0.46, 0.024), wrap(-0.07, 0.07, 0.03, 5, HIDE)], arc = (w, h, k) => { const o = [], m = 8; for (let i = 0; i <= m; i++) { const u = i / m * 2 - 1, e = Math.pow(1 - Math.abs(u), 0.55); o.push([0.42 - u * u * h, u * w, Math.max(0.004, k * e), Math.max(0.004, k * 1.25 * e)]); } return o; };
        if (t <= 0) G.push(bar(arc(0.23, 0.1, 0.03), ROUND, grain, { r: 0.65 }));
        else if (t === 1) { const a = arc(0.24, 0.11, 0.036), R = MK.rand(4); a.forEach((q, i) => { if (i && i < 8) { q[2] *= 0.85 + R() * 0.35; q[3] *= 0.85 + R() * 0.35; q[0] += (R() - 0.5) * 0.014; } }); G.push(bar(a, CHIP, chip('#8d8c98', '#4e4c5c'), { r: 0.45 }), wrap(0.375, 0.465, 0.046, 4, '#c9b187')); }
        else if (t === 2) G.push(bar(arc(0.26, 0.12, 0.034), [[0.8, 0.8], [0.8, -0.8], [-0.8, -0.8], [-0.8, 0.8]], (x, y, z) => MK.mix('#c4d0e6', '#ffffff', clamp((Math.abs(z) - 0.1) * 6, 0, 1)), STEEL), P(MK.at(MK.box(0.08, 0.1, 0.085, 0.016, 1), 0, 0.42, 0), '#aab6cf', M(0.35, 0.4)), P(MK.at(MK.ball(0.02, 0.02, 0.02, 8), 0.038, 0.42, 0), BRASS, M(0.3, 0.25, 0.05)), P(MK.at(MK.ball(0.02, 0.02, 0.02, 8), -0.038, 0.42, 0), BRASS, M(0.3, 0.25, 0.05)));
        else { for (const s of [-1, 1]) G.push(bar([[0.42, s * 0.03, 0.034, 0.042], [0.415, s * 0.1, 0.036, 0.046], [0.37, s * 0.2, 0.024, 0.032], [0.28, s * 0.285, 0.002, 0.002]], DIAMOND, (x, y, z) => MK.mix('#38b9ad', '#d9fff9', clamp(Math.abs(z) * 3.4, 0.1, 0.9)), MOON)); G.push(P(MK.at(MK.box(0.09, 0.11, 0.09, 0.02, 1), 0, 0.42, 0), '#e4e6f6', M(0.25, 0.15, 0.1)), P(MK.at(flat(MK.turn([[0, 0], [0.024, 0.01], [0.02, 0.05], [0, 0.085]], 6)), 0, 0.465, 0), '#c9fff7', MOON)); }
        return join(G);
      },
      axe(t) {
        const G = [stick(-0.17, 0.47, 0.024), wrap(-0.07, 0.07, 0.03, 5, HIDE)], edge = 0.215;
        // the head: an outline in the y-z plane (first number: toward the blade), thinned toward the cutting edge
        const head = (o, th, col, m, rough) => { const g = MK.at(MK.slab(o, th, th * 0.16), 0, 0, 0, 0, PI / 2), p = g.attributes.position.array, R = MK.rand(6); for (let i = 0; i < p.length; i += 3) { p[i] *= lerp(1, 0.12, clamp((-p[i + 2] - 0.03) / (edge - 0.03), 0, 1)); if (rough) { const h = Math.sin(p[i + 1] * 91 + p[i + 2] * 57) * 0.006; p[i + 1] += h; p[i + 2] += h; } } void R; const q = flat(g); return P(q, col, m); };
        const O = [[-0.05, 0.36], [0.02, 0.355], [0.09, 0.31], [0.17, 0.235], [0.205, 0.3], [edge, 0.38], [0.205, 0.46], [0.17, 0.52], [0.09, 0.465], [0.02, 0.45], [-0.05, 0.445]];
        if (t <= 0) G.push(head(O, 0.07, grain, { r: 0.65 }));
        else if (t === 1) G.push(head([[-0.055, 0.35], [0.03, 0.36], [0.09, 0.3], [0.15, 0.25], [0.19, 0.31], [0.205, 0.38], [0.19, 0.44], [0.14, 0.5], [0.07, 0.47], [-0.045, 0.455]], 0.085, chip('#8d8c98', '#4e4c5c'), { r: 0.45 }, true), wrap(0.365, 0.445, 0.05, 4, '#c9b187'));
        else if (t === 2) G.push(head(O, 0.075, (x, y, z) => MK.mix('#b4c0d8', '#ffffff', z < -0.16 ? 1 : z < -0.03 ? 0.35 : 0), STEEL), P(MK.at(MK.turn([[0, 0.34], [0.036, 0.34], [0.036, 0.365], [0, 0.365]], hi ? 12 : 7), 0, 0, 0), BRASS, M(0.3, 0.25, 0.05)), P(MK.at(MK.turn([[0, 0.44], [0.036, 0.44], [0.036, 0.465], [0, 0.465]], hi ? 12 : 7), 0, 0, 0), BRASS, M(0.3, 0.25, 0.05)));
        else G.push(head([[0, 0.36], [0.08, 0.31], [0.16, 0.21], [0.205, 0.29], [edge, 0.39], [0.205, 0.48], [0.15, 0.55], [0.08, 0.47], [0, 0.45]], 0.075, (x, y, z) => MK.mix('#38b9ad', '#e2fffa', clamp((-z - 0.02) * 5, 0.1, 0.95)), MOON), P(MK.at(MK.box(0.09, 0.12, 0.1, 0.02, 1), 0, 0.405, 0.012), '#e4e6f6', M(0.25, 0.15, 0.1)), P(MK.at(flat(MK.turn([[0, 0], [0.026, 0.01], [0.02, 0.06], [0, 0.1]], 6)), 0, 0.405, 0.055, PI / 2), '#c9fff7', MOON));
        return join(G);
      },
      shears() {
        const G = [], red = '#e0503f';
        for (const s of [-1, 1]) {
          const L = [bar([[-0.02, 0, 0.009, 0.014], [0.05, 0.004, 0.011, 0.028], [0.2, 0.006, 0.009, 0.026], [0.31, 0, 0.002, 0.003]], [[1, 1], [1, -0.6], [0, -1], [-1, -0.6], [-1, 1]], (x, y, z) => MK.mix('#ffffff', '#b9c5dc', z > 0.004 ? 0.6 : 0.05), STEEL), P(MK.tube([[0, -0.02, 0], [0, -0.06, 0.012]], 0.015, 7), red, { r: 0.4 }), P(MK.at(new THREE.TorusGeometry(0.047, 0.016, hi ? 8 : 6, hi ? 20 : 12), 0, -0.115, 0.022, 0, PI / 2, 0, 1, 1.18, 1), red, { r: 0.4 })];
          for (const g of L) { MK.at(g, s * 0.01, 0, 0); if (s < 0) MK.at(g, 0, 0, 0, 0, 0, 0, 1, 1, -1); MK.at(g, 0, 0.15, 0, s * 0.27); G.push(g); }
        }
        G.push(P(MK.at(MK.turn([[0, -0.024], [0.017, -0.024], [0.017, 0.024], [0, 0.024]], hi ? 12 : 8), 0, 0.15, 0, 0, 0, PI / 2), BRASS, M(0.3, 0.25, 0.05))); return join(G);
      },
      bow() {
        const st = [], m = 12; for (let i = 0; i <= m; i++) { const u = i / m * 2 - 1, a = Math.abs(u); st.push([u * 0.315, 0.245 * Math.pow(a, 1.7) + (a > 0.9 ? 0.004 : 0), lerp(0.024, 0.012, a), lerp(0.022, 0.012, a)]); }
        const G = [bar(st, ROUND, (x, y) => MK.mix('#b5713a', '#6d3f24', clamp(Math.abs(y) * 2.2, 0, 1)), { r: 0.45 }), wrap(-0.06, 0.06, 0.03, 6, '#46439a')];
        for (const s of [-1, 1]) G.push(P(MK.at(MK.turn([[0, 0], [0.028, 0], [0.028, 0.014], [0, 0.014]], hi ? 12 : 7), 0, s * 0.066 - 0.007, 0), BRASS, M(0.3, 0.25, 0.05)), P(MK.at(MK.ball(0.02, 0.026, 0.02, hi ? 10 : 6), 0, s * 0.31, 0.24), CREAM, { r: 0.4 }), P(MK.at(MK.turn([[0, 0], [0.021, 0], [0.021, 0.012], [0, 0.012]], hi ? 10 : 6), 0, s * 0.19, 0.103, s * 0.95), CREAM));
        return MK.at(join(G), 0, 0, 0, 0, PI / 2);
      },
      pillow(t, team) {
        const T = TEAMS[team || 0], w = 0.29, h = 0.23, e = 0.55, out = (a, k) => { const c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.pow(Math.abs(c), e), y = Math.sign(s) * Math.pow(Math.abs(s), e), p = 1 - 0.13 * Math.pow(Math.abs(Math.cos(2 * a)), 3) + 0.05 * Math.pow(Math.abs(Math.sin(2 * a)), 6); return [x * w * p * k, y * h * p * k]; };
        const body = MK.blob(hi ? 32 : 16, hi ? 14 : 8, (d) => { const r = Math.hypot(d[0], d[2]), [x, y] = out(Math.atan2(d[2], d[0]), Math.pow(r, 0.8)), fold = 1 - 0.12 * Math.abs(Math.sin(Math.atan2(d[2], d[0]) * 6)) * r; return [x, y, Math.sign(d[1]) * 0.105 * Math.pow(Math.abs(d[1]), 0.8) * fold]; });
        const ring = []; for (let i = 0; i <= 40; i++) { const q = out(i / 40 * TAU, 1.0); ring.push([q[0], q[1], 0]); }
        const G = [P(body, (x, y, z) => MK.mix('#ffffff', '#d9c4e0', clamp((Math.hypot(x / w, y / h) - 0.55) * 0.7, 0, 0.35)), { r: 0.9 }), P(MK.tube(ring, 0.014, hi ? 7 : 5, { sub: 1 }), T.col, { r: 0.7 })];
        for (const s of [-1, 1]) G.push(P(MK.at(MK.slab(SL.iconShape(T.icon, 0.085), 0.02, 0.006), 0, 0, s * 0.1), T.col, { r: 0.8 }));
        return MK.at(join(G), 0, 0.17, 0);
      },
      bun() {
        const R = MK.rand(12), G = [P(MK.blob(hi ? 24 : 12, hi ? 14 : 8, (d) => { const y = d[1], w = 0.155 * (y < -0.4 ? 0.94 : 1); return [d[0] * w, y > 0 ? y * 0.105 : Math.max(y, -0.6) * 0.075, d[2] * w]; }), (x, y) => y < -0.02 ? '#e3b476' : MK.mix('#d98f3c', '#a85a22', clamp((y - 0.02) * 8, 0, 0.8)), { r: 0.3 })];
        for (let i = 0; i < (hi ? 22 : 10); i++) { const a = i * 2.4, r = 0.02 + Math.sqrt(i / 22) * 0.1, y = 0.105 * Math.sqrt(Math.max(0, 1 - r * r / 0.024)); G.push(P(MK.at(MK.ball(0.011, 0.005, 0.007, 6), Math.cos(a) * r, y + 0.001, Math.sin(a) * r, 0, R() * 6, 0), CREAM)); }
        return MK.at(join(G), 0, 0.09, 0);
      },
      ember: () => MK.at(IS.ember.clone(), 0, 0.12, 0, 0, 0, 0, 0.8), seed: () => MK.at(IS.seed.clone(), 0, 0.12, 0, 0, 0, 0, 0.8), arrow: () => IS.arrow
    };
    const geo = (name, tier, team) => once(name + (tier || 0) + ',' + (name === 'pillow' ? team || 0 : ''), () => { const g = MAKE[name](tier || 0, team); if (!g.boundingSphere) g.computeBoundingSphere(); return g; });
    const mat = (name) => name === 'ember' ? IS.glow : IS.mat;

    // ---------- pictures ----------
    let st = null;
    const N = 96, stage = () => { if (st) return st; const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20), a = new THREE.DirectionalLight('#fff0dc', 0.95), b = new THREE.HemisphereLight('#e4e2f6', '#75607e', 0.95), m = new THREE.Mesh(); a.position.set(0.9, 1.5, 0.7); scene.add(a, b, m); return (st = { scene, cam, m, t: new THREE.WebGLRenderTarget(N, N, { samples: 4 }) }); };
    const TURN = { blade: [0.45, -0.72], pick: [0.4, -0.72], axe: [0.4, -0.6], shears: [0.45, -0.6], bow: [-PI / 2 - 0.35, -0.75], pillow: [PI / 2 + 0.4, -0.2], bun: [0.3, 0, 0.5], ember: [0.3, 0], seed: [0.3, 0.25], arrow: [PI + 0.5, 0.75], vest: [-PI / 2 - 0.45, 0, 0.12] };   // turn round the y axis, tilt in the picture, look down from above
    function icon(name, tier, team) {
      return once('i' + name + (tier || 0) + ',' + (name === 'pillow' || name === 'vest' ? team || 0 : ''), () => {
        const { scene, cam, m, t } = stage(), [ry, tilt, down] = TURN[name], vest = name === 'vest';
        m.geometry = vest ? SL.armor(tier || 1, team || 0) : name === 'bow' ? join([geo('bow').clone(), P(MK.at(MK.cube(0.012, 0.6, 0.012, 0), 0.24, 0, 0), CREAM)]) : geo(name, tier, team); m.material = vest ? SL.mats[team || 0] : mat(name);
        // the picture looks along -x, with the working side (-z) to the right
        m.rotation.set(0, 0, 0); m.position.set(0, 0, 0); m.quaternion.setFromEuler(new THREE.Euler(0, ry, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -(down || 0.12))).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt)); m.updateMatrixWorld(true);
        const p = m.geometry.attributes.position, v = new THREE.Vector3(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); a = Math.min(a, v.z); b = Math.max(b, v.z); c = Math.min(c, v.y); d = Math.max(d, v.y); }
        const r = Math.max(b - a, d - c) / 2 * 1.16; cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.position.set(5, (c + d) / 2, (a + b) / 2); cam.lookAt(0, (c + d) / 2, (a + b) / 2); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        const col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), was = renderer.getRenderTarget(), px = new Uint8Array(N * N * 4);
        renderer.setRenderTarget(t); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(t, 0, 0, N, N, px); renderer.setRenderTarget(was); renderer.setClearColor(col, al);
        const cv = document.createElement('canvas'), out = document.createElement('canvas'); cv.width = cv.height = out.width = out.height = N; const x = cv.getContext('2d'), o = out.getContext('2d'), im = x.createImageData(N, N);
        for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const s = ((N - 1 - y) * N + i) * 4, q = (y * N + i) * 4, k = px[s + 3] / 255; if (k) { for (let j = 0; j < 3; j++) im.data[q + j] = Math.min(255, px[s + j] / k); im.data[q + 3] = px[s + 3]; } }
        x.putImageData(im, 0, 0);
        // a dark line round it, so it reads on both light and dark slots
        for (let i = 0; i < 12; i++) o.drawImage(cv, Math.cos(i / 12 * TAU) * 2.6, Math.sin(i / 12 * TAU) * 2.6); o.globalCompositeOperation = 'source-in'; o.fillStyle = '#241a2e'; o.fillRect(0, 0, N, N); o.globalCompositeOperation = 'source-over'; o.drawImage(cv, 0, 0);
        return `<svg viewBox="0 0 ${N} ${N}"><image width="${N}" height="${N}" href="${out.toDataURL('image/png')}"/></svg>`;
      });
    }
    return { geo, mat, icon };
  };
})();
