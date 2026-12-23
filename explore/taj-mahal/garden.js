/*
 * Explore, the Taj Mahal: the garden (see explore/ in README.md): the raised walks, the four arms of water with their fountains, the
 * marble pool in the middle, the star-shaped beds beside the water, and the paving of the forecourt. Runs in the Web Worker after
 * gate.js. The plan is the same one as in .github/scripts/explore/table_ta.py, which sinks the lawns and digs the channels.
 *
 * It is a charbagh, a garden in four parts: two channels cross in the middle, and paths cut each quarter into four again.
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, P = EX.parts, K = G.ASKit, X = L.extra, J = L.TAJ, PI = Math.PI, TAU = PI * 2, { white, red, black, rect, inlay, floor } = J;
  const HX = J.HX, CY = J.CY, CH = 2.3, BED = [4.5, 9.5], WALK = [9.5, 15.0], LANE = [75.2, 81.0], TANK = 17.6, HG = [HX - 2.4, (J.TY0 - J.GY0) / 2], EDGE = 7.0, POOL = 8.6, ARM = [TANK + 1.2, HG[1] - EDGE + 0.4, HG[0] - EDGE - 8.4], F0 = J.FORE;
  const GD = J.GARDEN = { CH, BED, WALK, LANE, TANK, HG, EDGE, POOL, ARM };
  // the sixteen lawns, the eight long beds and the four arms of water, as rings on the map
  const quarter = f => { const o = []; for (const sx of [1, -1]) for (const sy of [1, -1]) f((x, y) => [sx * x, CY + sy * y], o, sx, sy); return o; }, lawns = quarter((q, o) => { for (const i of [0, 1]) for (const j of [0, 1]) { const [x0, x1] = i ? [LANE[1], HG[0] - EDGE] : [WALK[1], LANE[0]], [y0, y1] = j ? [LANE[1] - 0.4, HG[1] - EDGE] : [WALK[1], LANE[0] - 0.4], c = TANK + 7.4; o.push((i || j ? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] : [[c, y0], [x1, y0], [x1, y1], [x0, y1], [x0, c], [c, c]]).map(p => q(...p))); } });
  const a0 = TANK + 6.2, beds = quarter((q, o) => { o.push(rect(BED[0], a0, BED[1], HG[1] - EDGE + 0.6).map(p => q(...p)), rect(a0, BED[0], HG[0] - EDGE - 8.0, BED[1]).map(p => q(...p))); });
  const arms = [rect(-CH, CY + ARM[0], CH, CY + ARM[1]), rect(-CH, CY - ARM[1], CH, CY - ARM[0]), rect(ARM[0], CY - CH, ARM[2], CY + CH), rect(-ARM[2], CY - CH, -ARM[0], CY + CH)], tank = rect(-TANK, CY - TANK, TANK, CY + TANK);
  Object.assign(GD, { lawns, beds, arms });

  X.push(T => {
    const b = J.cell(T, 'walks'), det = T.detail, D = T.decks, W = T.solidWalls, edge = (ring, out, h, w, y) => { let A = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; A += p[0] * q[1] - q[0] * p[1]; }); const R = A < 0 ? ring.slice().reverse() : ring, I = K.offsetPts(R, 0), O = K.offsetPts(R, out ? w : -w); for (let i = 0; i < R.length; i++) { const j = (i + 1) % R.length, p = I[i], q = I[j], u = O[j], v = O[i], y1 = y + h; const f = (m, n, r, s) => out ? b.quad(...m, ...n, ...r, ...s) : b.quad(...s, ...r, ...n, ...m), V = (c, z) => [c[0], z, -c[1]]; f(V(v, y1), V(u, y1), V(q, y1), V(p, y1)); f(V(q, y - 0.5), V(p, y - 0.5), V(p, y1), V(q, y1)); f(V(v, y - 0.1), V(u, y - 0.1), V(u, y1), V(v, y1)); } };
    // the walks stand a hand above the lawns
    floor(b, 'walkpave', [1.0, 0.98, 0.96], 0.02, rect(-HX + 0.5, J.GY0 - 0.6, HX - 0.5, J.TY0 + 0.4), lawns.concat(beds, arms, [tank]).map(r => r.map(q => q.slice())), 0);
    red(b, 1.06); lawns.concat(beds).forEach(r => edge(r, true, 0.03, 0.22, 0.02));
    // a kerb of red stone along the water with a white line, and the fountains down its middle
    arms.forEach(r => { red(b, 1.08); edge(r, true, 0.15, 0.55, 0.02); white(b, 0.95); edge(K.offsetPts(r, 0), true, 0.155, 0.10, 0.02); W.push(...r.map((p, i) => { const q = r[(i + 1) % 4]; return [p[0], p[1], q[0], q[1], -2, 1.5]; })); });
    const spout = (x, y, h) => { b.push(); b.move(x, h - 0.32, -y); white(b, 0.9); J.bud(b); b.pop(); }; for (const s of [-1, 1]) { for (let i = 0; i < 14; i++) spout(0, CY + s * (ARM[0] + 4.4 + i * 8.7), -0.14); for (let i = 0; i < 13; i++) spout(s * (ARM[0] + 4.4 + i * 8.7), CY, -0.14); }

    // one marigold: a tuft of narrow leaves with one or two round heads over it
    const marigold = (b, x, y, r, c) => { const g = -0.29, n = det > 1 ? 9 : 6; for (let k = 0; k < n; k++) { const a = k * 2.39996 + r * 7, l = 0.07 + 0.08 * ((k * 5 + 3) % 7) / 7, h = 0.10 + 0.07 * ((k * 3 + 1) % 5) / 5, cx = Math.cos(a), cy = Math.sin(a), w = 0.036, A = [x - cy * w, g, -(y + cx * w)], B = [x + cy * w, g, -(y - cx * w)], C = [x + cx * l, g + h, -(y + cy * l)], q = 0.6 + 0.5 * ((k * 4) % 5) / 5, v = (p, t) => { b.tint(0.10 * t, 0.21 * t, 0.045 * t); b.vert(p[0], p[1], p[2], cx * 0.4, 0.9, -cy * 0.4, 0, 0); }; v(A, 0.35); v(B, 0.35); v(C, q); v(B, 0.35); v(A, 0.35); v(C, q); }
      for (let k = 0; k < (r > 0.45 ? 2 : 1); k++) { const h = g + 0.17 + 0.05 * r - k * 0.04, R = 0.040 + 0.014 * ((r * 3 + k * 0.6) % 1); c ? b.tint(0.90, 0.33 + 0.10 * r, 0.02) : b.tint(0.93, 0.60, 0.05); b.push(); b.move(x + k * 0.085 * Math.cos(r * 40), h, -y + k * 0.085 * Math.sin(r * 40)); b.ball(R, 5, 0.72); b.pop(); } };
    /* the beds: stars and long hexagons outlined in stone, with marigolds in the stars */
    const star = (x, y, r, ry) => { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = i % 2 ? 0.74 : 1; p.push([x + Math.cos(a) * r * k, y + Math.sin(a) * (ry || r) * k]); } return p; }, m = 5.5;
    beds.forEach((bd, k) => { const xs = bd.map(p => p[0]), ys = bd.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), up = y1 - y0 > x1 - x0, l = up ? y1 - y0 : x1 - x0, n = Math.floor(l / m); for (let i = 0; i < n; i++) { const c = (i + 0.5) / n * l, x = up ? (x0 + x1) / 2 : x0 + c, y = up ? y0 + c : (y0 + y1) / 2; red(b, 1.05); edge(star(x, y, 2.05), true, 0.19, 0.11, -0.32); if (det > 0 && i % 2 === k % 2) { b.set('paint'); const N = det > 1 ? 46 : 22; for (let f = 0; f < N; f++) { const a = f * 2.39996, r = 1.16 * Math.sqrt((f + 0.5) / N), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; marigold(b, px, py, (f * 7 + i * 3) % 11 / 11, f % 3); } } } });

    /* the pool in the middle, on a marble platform you go up to by steps on every side */
    const PH = 1.2, tk = J.cell(T, 'tank'); { const b = tk; for (let k = 0; k < 4; k++) { const deg = k * 90; P.stand(b, 0, CY, 0, deg); b.move(0, 0, TANK); red(b); b.quad(-TANK, -0.4, 0, TANK, -0.4, 0, TANK, PH, 0, -TANK, PH, 0); J.foot(b, -TANK, TANK, 0, 0.18); for (let i = 0; i < 10 && det > 0; i++) inlay(b, -TANK + i * TANK / 5 + 0.12, 0.34, -TANK + (i + 1) * TANK / 5 - 0.12, PH - 0.22, 0.045, 0.015); white(b); b.box(-TANK, PH - 0.13, 0, TANK, PH + 0.02, 0.09, 'zxX'); b.pop();
        for (const s of [-1, 1]) P.flight(T, b, 0, CY, deg, s * 7.4 - 2.2, s * 7.4 + 2.2, [[TANK, PH], [TANK + 2.4, 0.02]], { key: 'agra', tint: [1.04, 1.02, 1], rise: 0.17 });
        const c = P.frame(0, CY, deg), w = (x0, x1) => { const p = c(x0, TANK), q = c(x1, TANK); W.push([p[0], p[1], q[0], q[1], -1, PH - 0.3]); }; w(-TANK, -9.6); w(-5.2, 5.2); w(9.6, TANK); }
      // the pool's outline: a square with a round bite out of the middle of each side and a lotus at each corner
      const lobe = []; for (let k = 0; k < 4; k++) { const a = k * PI / 2, R = (x, z) => [x * Math.cos(a) - z * Math.sin(a), CY + x * Math.sin(a) + z * Math.cos(a)], h = POOL - 0.9; [[h, -h + 1.6], [h, -3.0]].forEach(p => lobe.push(R(...p))); for (let i = 0; i <= 10; i++) { const t = -PI / 2 + i / 10 * PI; lobe.push(R(h - 1.1 + Math.cos(t) * 1.8, Math.sin(t) * 2.4)); } [[h, 3.0], [h, h - 1.6]].forEach(p => lobe.push(R(...p))); for (let i = 1; i < 6; i++) { const t = i / 6 * PI / 2; lobe.push(R(h - Math.sin(t) * 1.6, h - 1.6 + (1 - Math.cos(t)) * 1.6)); } }
      floor(b, 'plinthpave', [0.80, 0.79, 0.77], PH, tank, [lobe.map(q => q.slice())], 0); white(b); { const b0 = b, R = lobe; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; b0.quad(q[0], 0.2, -q[1], p[0], 0.2, -p[1], p[0], PH, -p[1], q[0], PH, -q[1]); } }
      const rim = K.offsetPts(lobe, 0.42); white(b, 1.02); for (let i = 0; i < lobe.length; i++) { const j = (i + 1) % lobe.length, p = lobe[i], q = lobe[j], u = rim[j], v = rim[i], y = PH + 0.12; b.quad(v[0], y, -v[1], u[0], y, -u[1], q[0], y, -q[1], p[0], y, -p[1]); b.quad(q[0], PH - 0.1, -q[1], p[0], PH - 0.1, -p[1], p[0], y, -p[1], q[0], y, -q[1]); b.quad(v[0], PH - 0.1, -v[1], u[0], PH - 0.1, -u[1], u[0], y, -u[1], v[0], y, -v[1]); W.push([p[0], p[1], q[0], q[1], PH - 1, PH + 1.5]); }
      for (const [x, y] of [[0, 0], [-4, -4], [4, -4], [-4, 4], [4, 4]]) { b.push(); b.move(x, 0.62, -CY - y); white(b, 0.95); b.scale(1.3); J.bud(b); b.pop(); } D.push({ p: [tank.map(q => q.slice()), lobe.map(q => q.slice())], h: PH });
      // the marble bench everyone sits on for a photograph, with the tomb behind it, and three more
      for (let k = 0; k < 4; k++) { P.stand(b, 0, CY, PH, k * 90 + 180); b.move(0, 0, -13.2); white(b, 1.0); b.box(-1.5, 0.40, -0.32, 1.5, 0.50, 0.32); for (const s of [-1, 1]) { b.box(s * 1.18 - 0.11, 0, -0.27, s * 1.18 + 0.11, 0.40, 0.27, 'yY'); b.box(s * 1.18 - 0.16, 0, -0.30, s * 1.18 + 0.16, 0.07, 0.30, 'y'); } b.pop(); } }

    // stone seats along the walks
    const seat = (x, y, deg) => { P.stand(b, x, y, 0.02, deg); red(b, 1.05); b.box(-0.85, 0.40, -0.22, 0.85, 0.49, 0.22); for (const s of [-1, 1]) b.box(s * 0.6 - 0.08, 0, -0.18, s * 0.6 + 0.08, 0.40, 0.18, 'yY'); b.pop(); }; for (const s of [-1, 1]) for (const t of [-1, 1]) { for (let i = 0; i < 10; i++) { const y = CY + t * (TANK + 14 + i * 11); if (Math.abs(y - CY) > LANE[0] - 3 && Math.abs(y - CY) < LANE[1] + 3) continue; seat(s * (WALK[1] - 0.45), y, s > 0 ? 270 : 90); } for (let i = 0; i < 9; i++) { const x = s * (TANK + 14 + i * 11); if (Math.abs(x) > LANE[0] - 3 && Math.abs(x) < LANE[1] + 3) continue; seat(x, CY + t * (WALK[1] - 0.45), t > 0 ? 180 : 0); } }

    /* the forecourt's paving, and its streets */
    const fl = [[16, 76, -433, -397], [12, 76, -505, -450]], FL = fl.flatMap(([a, c, d, e]) => [1, -1].map(s => rect(...(s > 0 ? [a, d, c, e] : [-c, d, -a, e])))), co = J.cell(T, 'forecourt'), xw = 82.2, ys = -441.5; floor(co, 'flagred', [1.0, 0.98, 0.96], F0, [[-xw, J.FY0 + 0.4], [xw, J.FY0 + 0.4], [xw, ys - 8.0], [HX - 1, ys - 8.0], [HX - 1, ys + 8.0], [xw, ys + 8.0], [xw, J.GATE[0] + 2.2], [-xw, J.GATE[0] + 2.2], [-xw, ys + 8.0], [-HX + 1, ys + 8.0], [-HX + 1, ys - 8.0], [-xw, ys - 8.0]], FL.map(r => r.map(q => q.slice())), 0); red(b, 1.05); FL.forEach(r => edge(r, true, 0.10, 0.25, F0));
  });
})(typeof self !== 'undefined' ? self : this);
