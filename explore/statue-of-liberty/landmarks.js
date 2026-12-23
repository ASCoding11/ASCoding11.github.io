/*
 * Explore: the Statue of Liberty, her pedestal and the star-shaped fort she stands in (see explore/ in README.md). Every level
 * was read off the 3D Elevation Program's laser survey, and checked against the sizes the National Park Service publishes;
 * the detail is our own reading of how it looks. She herself is sculpted by .github/scripts/explore/sculpt_li.py.
 * Runs in the Web Worker. Each function takes the island being built, the building's record and its number.
 */
(function (G) {
  'use strict';
  const EX = G.EX, K = G.ASKit, P = EX.parts, L = EX.landmarks, PI = Math.PI, stand = P.stand; L.extra = L.extra || [];

  /* ---------- small parts ---------- */
  const paint = (key, t) => (b, v) => { v = v || 1; b.set(key); b.tint(t[0] * v, t[1] * v, t[2] * v); };
  const smooth = paint('pale', [0.86, 0.80, 0.73]), rough = paint('ashlar', [1.16, 1.07, 0.97]), old = paint('ashlar', [0.86, 0.82, 0.76]), cope = paint('pale', [0.70, 0.67, 0.62]), pave = paint('pathC', [0.95, 0.93, 0.88]), bronze = paint('bronze', [0.62, 0.70, 0.62]), copper = paint('patina', [0.98, 1, 1]), dark = paint('panel', [0.06, 0.06, 0.06]), iron = paint('panel', [0.24, 0.26, 0.26]);
  L.liPaint = { smooth, rough, old, cope, pave, bronze, copper, dark, iron };
  const at = (b, x, y, z, f) => { b.push(); b.move(x, y, z); f(b); b.pop(); };
  // the four sides of a square, out from its middle: f(b, side) with x along the side and z out from the middle
  const four = (b, f) => { for (let k = 0; k < 4; k++) { b.push(); b.turn(k * PI / 2); f(b, k); b.pop(); } };
  // a profile run all round a square, its corners mitred: [[half the width, height], ...] from the bottom up
  const round = (b, prof) => four(b, _ => { for (let i = 1; i < prof.length; i++) { const [p, y] = prof[i - 1], [q, z] = prof[i]; b.quad(-p, y, p, p, y, p, q, z, q, -q, z, q); } });
  const top = (b, h, y) => b.quad(-h, y, h, h, y, h, h, y, -h, -h, y, -h);
  // rough stone: blocks w wide and h high laid over a face from (x0, y0) to (x1, y1) at z = 0, each hewn a little differently
  const hewn = (b, R, x0, x1, y0, y1, rows, w, out) => {
    const h = (y1 - y0) / rows; if (b.detail < 1) { b.quad(x0, y0, out, x1, y0, out, x1, y1, out, x0, y1, out); return; }
    for (let r = 0; r < rows; r++) { let u = x0; const off = r & 1 ? 0.5 : 1; let first = true; while (u < x1 - 0.05) { let l = w * (0.82 + 0.36 * R()) * (first ? off : 1); first = false; if (x1 - u - l < w * 0.4) l = x1 - u; const a = u + 0.012, c = u + l - 0.012, y = y0 + r * h + 0.012, z = y0 + (r + 1) * h - 0.012, e = 0.05, n = b.detail > 1 ? 3 : 2, k = 0.9 + 0.2 * R(), t0 = [b.cr, b.cg, b.cb]; b.cr = Math.min(255, t0[0] * k); b.cg = Math.min(255, t0[1] * k); b.cb = Math.min(255, t0[2] * k);
        const g = []; for (let j = 0; j <= n; j++) { const q = []; for (let i = 0; i <= n; i++) { const m = i % n && j % n; q.push([a + e + (c - a - 2 * e) * i / n, y + e + (z - y - 2 * e) * j / n, out * (m ? 1 + 0.75 * R() : 0.55 + 0.35 * R())]); } g.push(q); }
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) b.quad(...g[j][i], ...g[j][i + 1], ...g[j + 1][i + 1], ...g[j + 1][i]);
        const o = [[a, y, 0], [c, y, 0], [c, z, 0], [a, z, 0]], q = [g[0][0], g[0][n], g[n][n], g[n][0]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(...o[i], ...o[j], ...q[j], ...q[i]); } [b.cr, b.cg, b.cb] = t0; u += l; } }
  };
  L.liParts = { at, four, round, top, hewn };

  /* ---------- where things are ---------- */
  // metres to the right of someone looking her in the face (u) and towards them (v), from the middle of the pedestal
  const CX = -3.69, CY = 5.07, DEG = 146.7, F = P.frame(CX, CY, DEG), Z0 = 4.89, H = z => z - Z0;   // H: a height in the survey, as a height here
  const STAR = [[0.5, 51.6], [18, 34], [33.4, 37], [33.3, 17.8], [46, 10.3], [35.2, -0.7], [45, -11.2], [33, -17.2], [33.4, -33], [17.1, -33.7], [10.7, -46.5], [3.2, -38.4], [-2.6, -38.4], [-11, -46.5], [-17, -33.5], [-33.8, -33.6], [-33.4, -17.5], [-46.6, -11.7], [-35.7, -0.6], [-46.9, 10.3], [-33.7, 17.9], [-34, 36.2], [-17.8, 33.4]];
  const ROOF = H(12.05), RIM = H(12.75), ONE = H(16), TWO = H(19.2), DECK = TWO + 21.8, HEEL = TWO + 28.3, THICK = 1.35;
  const COURT = [[-15.55, -33.4], [-10.56, -44.2], [-4.2, -38.07], [-4.2, -33.4]], IN = -0.5, LOW = 1.1;       // the sunk court, with the stair from the gate to the roof
  const deck = (T, x0, x1, z0, z1, h0, h1) => P.deck(T, CX, CY, DEG, x0, x1, z0, z1, h0, h1);
  const line = (T, a, c, lo, hi) => { const p = F(...a), q = F(...c); T.solidWalls.push(lo === undefined ? [...p, ...q] : [...p, ...q, lo, hi]); };
  const loop = (T, pts, lo, hi, skip) => pts.forEach((p, i) => { if (!skip || !skip(i)) line(T, p, pts[(i + 1) % pts.length], lo, hi); });
  const sq = h => [[-h, -h], [h, -h], [h, h], [-h, h]];
  // steps along one side of a level: a landing in the middle at h1, `half` wide each way, and a flight down each way to `end` at h0
  const pair = (T, b, v0, v1, half, end, h1, h0, o) => {
    const lo = Math.min(v0, v1), hi = Math.max(v0, v1), out = Math.abs(v1) > Math.abs(v0) ? v1 : v0, s = Math.sign(out); o = Object.assign({ key: 'pale', tint: [0.80, 0.75, 0.69], tread: [0.9, 0.86, 0.8], deep: h1 - h0 + 0.1, cheek: 1.0 }, o);
    for (const d of [1, -1]) P.flight(T, b, CX, CY, DEG - 90 * d, d > 0 ? -hi : lo, d > 0 ? -lo : hi, [[half, h1], [end, h0]], o);
    stand(b, CX, CY, 0, DEG); rough(b, 0.95); const z = s > 0 ? hi : lo; at(b, 0, 0, z, _ => { if (s < 0) b.turn(PI); hewn(b, K.RNG(9), -half, half, h0 - 0.1, h1 - 0.1, Math.round((h1 - h0) / 0.55), 1.3, 0.06); });
    smooth(b, 0.95); b.box(-half, h1 - 0.12, lo, half, h1, hi, ''); at(b, 0, h1, z, _ => { if (s < 0) b.turn(PI); b.box(-half, 0, -0.36, half, 0.9, 0.04, 'y'); cope(b, 1.15); b.box(-half - 0.05, 0.9, -0.42, half + 0.05, 1.02, 0.1); }); b.pop();
    deck(T, -half, half, lo, hi, h1); line(T, [-half, z - s * 0.2], [half, z - s * 0.2]);
  };
  // a low stone wall round the edge of a level, left open for |u| < gap on the sides that have steps
  const parapet = (T, b, hu, hv, y, gap) => four(b, (_, k) => { const w = k & 1 ? hv : hu, d = k & 1 ? hu : hv, p = k & 1 ? [[-w, w]] : [[-w, -gap], [gap, w]]; p.forEach(q => { smooth(b, 0.92); b.box(q[0], y - 0.02, d - 0.38, q[1], y + 0.92, d, 'yY'); cope(b, 1.15); b.box(q[0] - 0.04, y + 0.92, d - 0.44, q[1] + 0.04, y + 1.05, d + 0.07); }); });

  /* ==================== Fort Wood ==================== */
  function fort(T, b) {
    const ring = STAR.map(p => F(...p)), R = K.RNG(1811), off = (d, y) => K.offsetPts(STAR, d).map(p => [p[0], y, p[1]]), wall = (A, B, skip) => A.forEach((p, i) => { if (skip && skip(i)) return; const j = (i + 1) % A.length; b.quad(...A[j], ...p, ...B[i], ...B[j]); });
    // STAR runs clockwise seen from above in this frame (u right, v towards you), so each wall is drawn from its far end back
    stand(b, CX, CY, 0, DEG); const gate = i => i === 11;
    old(b); wall(off(0.34, -3), off(0.24, 0.5), gate); cope(b, 0.9); wall(off(0.24, 0.5), off(0.02, 0.72), gate); old(b); wall(off(0.02, 0.72), off(-0.10, ROOF - 0.32), gate);
    // the front of the wall that has the gate in it, with an arched opening
    { const a = STAR[11], c = STAR[12], x = (a[0] + c[0]) / 2, l = a[0] - c[0]; at(b, x, IN - 0.05, a[1] + 0.02, _ => { b.turn(PI); b.push(); b.move(-l / 2, 0, 0); old(b); b.wall(l, ROOF - 0.32 - IN, 0.9, [{ x: l / 2, y: 0, w: 2.7, h: 3.35, type: 'round', k: 0 }], { sides: false, holeTint: 0.8 }); b.pop(); smooth(b);
        const n = 11; for (let i = 0; i < n; i++) { const t0 = i / n * PI, t1 = (i + 1) / n * PI, r0 = 1.35, r1 = i === 5 ? 2.15 : 1.95, y = 2.0, d = i === 5 ? 0.22 : 0.14, q = (t, r) => [Math.cos(t) * r, y + Math.sin(t) * r]; const A = q(t0 + 0.012, r0), B = q(t0 + 0.012, r1), C = q(t1 - 0.012, r1), D = q(t1 - 0.012, r0); b.quad(...A, d, ...B, d, ...C, d, ...D, d); b.quad(...B, 0, ...C, 0, ...C, d, ...B, d); b.quad(...C, d, ...C, 0, ...D, 0, ...D, d); b.quad(...B, 0, ...B, d, ...A, d, ...A, 0); }
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(s > 0 ? 1.35 : -1.95, i * 0.5 + 0.015, 0, s > 0 ? 1.95 : -1.35, i * 0.5 + 0.485, 0.14, ''); }); }
    // the round moulding under the parapet, the parapet and its worn coping
    smooth(b, 0.8); const P1 = [[-0.10, ROOF - 0.32], [0.10, ROOF - 0.26], [0.17, ROOF - 0.15], [0.10, ROOF - 0.04], [-0.05, ROOF]]; for (let i = 1; i < P1.length; i++) wall(off(...P1[i - 1]), off(...P1[i]));
    old(b, 0.98); wall(off(-0.05, ROOF), off(-0.08, RIM - 0.14)); cope(b); wall(off(-0.02, RIM - 0.14), off(-0.02, RIM)); { const a = off(-0.02, RIM), c = off(-THICK, RIM + 0.03); wall(a, c); } old(b, 1.05); { const a = off(-THICK, ROOF - 0.05), c = off(-THICK, RIM + 0.03); a.forEach((p, i) => { const j = (i + 1) % a.length; b.quad(...p, ...a[j], ...c[j], ...c[i]); }); }
    // the roof: a flat walk all round, with a hole where the court is
    const hole = [[-14.0, -33.4], [-14.0, -35.0], [-14.81, -35.0], [-10.56, -44.2], [-4.2, -38.07], [-4.2, -33.4]], inner = K.offsetPts(STAR, -THICK); pave(b); b.push(); b.pitch(-PI / 2); b.extrude(inner.map(p => [p[0], -p[1]]), [hole.map(p => [p[0], -p[1]]), sq(20)], ROOF - 0.3, ROOF, { sides: false, holes: false }); b.pop();
    const map = r => r.map(p => F(...p)); (T.decks = T.decks || []).push({ p: [map(inner), map(hole)], h: ROOF });
    // the court: its walls, its floor and the long stair up
    old(b, 0.9); const cq = (p, q, y0, y1) => b.quad(p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1], p[0], y1, p[1]); cq([-10.56, -44.2], [-15.55, -33.4], LOW - 0.3, RIM); cq([-4.2, -38.07], [-10.56, -44.2], LOW - 0.3, RIM); cq([-15.55, -33.4], [-4.2, -33.4], LOW - 0.3, ROOF); cq([-4.2, -33.4], [-4.2, -36.2], LOW - 0.3, ROOF); cq([-4.2, -36.2], [-4.2, -37.9], 3.6, ROOF); cq([-4.2, -37.9], [-4.2, -38.07], LOW - 0.3, ROOF);
    pave(b, 0.9); b.push(); b.pitch(-PI / 2); b.extrude(COURT.map(p => [p[0], -p[1]]), [], LOW - 0.2, LOW, { sides: false }); b.pop(); T.decks.push({ p: [map(COURT)], h: LOW });
    // rails round the hole
    const rail = (p, q, y) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); b.push(); b.move(p[0], y, p[1]); b.turn(Math.atan2(-(q[1] - p[1]), q[0] - p[0])); iron(b); for (const h of [1.08, 0.12]) b.box(0, h - 0.025, -0.025, l, h + 0.025, 0.025); const n = Math.max(1, Math.round(l / 0.13)); for (let i = 0; i <= n; i++) { const t = i % 12 === 0 ? 0.03 : 0.009; b.box(l * i / n - t, 0, -t, l * i / n + t, 1.08, t, 'yY'); } b.pop(); };
    L.liRail = (b2, p, q, y) => { const k = b; b = b2; rail(p, q, y); b = k; };
    rail([-13.9, -33.35], [-4.15, -33.35], ROOF); rail([-4.15, -33.35], [-4.15, -36.9], ROOF); rail([-14.75, -35.05], [-14.0, -35.05], ROOF);
    b.pop();
    const st = { key: 'pale', tint: [0.72, 0.68, 0.62], tread: [0.84, 0.80, 0.75], rise: 0.165 };
    P.flight(T, b, CX, CY, DEG - 90, 33.42, 35.0, [[-15.5, ROOF], [-14.0, ROOF], [-5.4, LOW]], Object.assign({ deep: 6.2 }, st));
    P.flight(T, b, CX, CY, DEG - 90, 36.22, 37.88, [[-4.9, LOW], [-4.6, LOW], [-1.0, IN]], Object.assign({ deep: 1.8 }, st));
    stand(b, CX, CY, 0, DEG); iron(b); { const l = Math.hypot(8.6, ROOF - LOW), a = Math.atan2(ROOF - LOW, 8.6); for (const h of [1.0, 0.5]) { b.push(); b.move(-5.4, LOW + h, -34.95); b.roll(PI - a); b.box(0, -0.025, -0.025, l, 0.025, 0.025); b.pop(); } for (let i = 0; i <= 6; i++) { const u = -5.4 - 8.6 * i / 6, y = LOW + (ROOF - LOW) * i / 6; b.box(u - 0.025, y - 0.1, -34.975, u + 0.025, y + 1.0, -34.925, 'y'); } }
    // the gate passage and the great doors at its end
    old(b, 0.92); b.quad(-1.6, IN, -34.9, -1.6, IN, -36.2, -1.6, 3.6, -36.2, -1.6, 3.6, -34.9); b.quad(-1.6, IN, -37.9, -1.6, IN, -38.4, -1.6, 3.6, -38.4, -1.6, 3.6, -37.9); b.quad(1.6, IN, -38.4, 1.6, IN, -34.9, 1.6, 3.6, -34.9, 1.6, 3.6, -38.4);
    for (const z of [[-36.2, 1], [-37.9, -1]]) { if (z[1] > 0) b.quad(-1.6, IN - 0.3, z[0], -4.2, IN - 0.3, z[0], -4.2, 3.6, z[0], -1.6, 3.6, z[0]); else b.quad(-4.2, IN - 0.3, z[0], -1.6, IN - 0.3, z[0], -1.6, 3.6, z[0], -4.2, 3.6, z[0]); }
    b.quad(1.6, IN, -34.9, -1.6, IN, -34.9, -1.6, 3.6, -34.9, 1.6, 3.6, -34.9); smooth(b, 0.7); b.quad(-4.2, 3.6, -38.4, 1.6, 3.6, -38.4, 1.6, 3.6, -34.9, -4.2, 3.6, -34.9); pave(b, 0.8); b.quad(-1.6, IN, -34.9, 1.6, IN, -34.9, 1.6, IN, -39.4, -1.6, IN, -39.4);
    at(b, 0, IN, -34.95, _ => { b.turn(PI); smooth(b); b.box(-1.5, 0, 0, -1.2, 3.1, 0.12, 'y'); b.box(1.2, 0, 0, 1.5, 3.1, 0.12, 'y'); b.box(-1.5, 2.8, 0, 1.5, 3.15, 0.14, ''); bronze(b); for (const s of [-1, 1]) { b.box(s > 0 ? 0.01 : -1.19, 0, 0, s > 0 ? 1.19 : -0.01, 2.8, 0.06, 'y'); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const x = s * (0.32 + c * 0.55), y = 0.42 + r * 0.66; b.taper(x - 0.22, y - 0.26, 0.06, x + 0.22, y + 0.26, 0.1, 0.03, 0.0, ''); at(b, x, y, 0.09, _2 => { b.pitch(PI / 2); b.lathe([[0.1, 0], [0.09, 0.04], [0.001, 0.06]], 8); }); } } });
    b.pop();
    // what you can't walk through. A line can say between which heights it stands, so that the roof's edge doesn't stop you on the ground
    loop(T, STAR, -6, ROOF - 0.7, i => i === 11); line(T, [3.2, -38.4], [1.6, -38.4], -6, ROOF - 0.7); line(T, [-1.6, -38.4], [-2.6, -38.4], -6, ROOF - 0.7); for (const s of [1.6, -1.6]) line(T, [s, -38.4], [s, s > 0 ? -34.9 : -37.9], -6, 5); line(T, [-1.6, -36.2], [-1.6, -34.9], -6, 5); line(T, [-1.6, -34.9], [1.6, -34.9], -6, 5); line(T, [-1.6, -37.9], [-4.2, -37.9], -6, 5); line(T, [-1.6, -36.2], [-4.2, -36.2], -6, 5);
    loop(T, inner, ROOF - 0.6, ROOF + 2); line(T, COURT[0], COURT[1], -2, ROOF + 2); line(T, COURT[1], COURT[2], -2, ROOF + 2); line(T, [-4.2, -38.07], [-4.2, -37.9], -2, ROOF + 2); line(T, [-4.2, -37.9], [-4.2, -36.2], ROOF - 0.6, ROOF + 2); line(T, [-4.2, -36.2], [-4.2, -33.4]); line(T, [-14.0, -33.4], [-4.2, -33.4]); line(T, [-5.6, -35.0], [-14.9, -35.0]);
  }

  /* ---------- the two stone levels between the fort and the pedestal ---------- */
  function levels(T, b) {
    const R = K.RNG(33), lev = (h, y0, y1, rows, gap) => { stand(b, CX, CY, 0, DEG); four(b, (_, k) => { b.move(0, 0, h - 0.06); rough(b, 0.95); hewn(b, R, -h, h, y0 - 0.1, y1 - 0.3, rows, 1.5, 0.07); }); smooth(b, 0.92); round(b, [[h - 0.02, y1 - 0.3], [h + 0.07, y1 - 0.26], [h + 0.07, y1 - 0.02], [h, y1]]); pave(b); top(b, h, y1); parapet(T, b, h, h, y1, gap); b.pop(); deck(T, -h, h, -h, h, y1); };
    lev(20.1, ROOF, ONE, 6, 7); lev(13.0, ONE, TWO, 5, 3.8);
    const edge = (h, y, gap) => { const g = h - 0.2; line(T, [g, -g], [g, g], y - 4.2, y + 2); line(T, [-g, -g], [-g, g], y - 4.2, y + 2); for (const s of [1, -1]) { line(T, [-g, s * g], [-gap, s * g], y - 4.2, y + 2); line(T, [gap, s * g], [g, s * g], y - 4.2, y + 2); } }; edge(20.1, ONE, 7); edge(13.0, TWO, 3.8);
    for (const s of [1, -1]) { pair(T, b, s * 20.1, s * 22.5, 7, 13.7, ONE, ROOF); pair(T, b, s * 13.0, s * 15.1, 3.8, 9.3, TWO, ONE); }
  }

  /* ==================== the pedestal ==================== */
  function pedestal(T, b) {
    stand(b, CX, CY, TWO, DEG); const R = K.RNG(1886), D = b.detail, seg = D > 1 ? 28 : 14;
    // the foot, and the lowest stage with a doorway in the middle of each side
    smooth(b); round(b, [[9.62, -0.4], [9.62, 0.55], [9.5, 0.72], [9.42, 0.9]]); round(b, [[9.42, 0.9], [9.12, 4.3]]); round(b, [[9.12, 4.3], [9.22, 4.34], [9.42, 4.5], [9.42, 4.72], [8.8, 4.82]]);
    four(b, (_, k) => {
      const lean = Math.atan2(0.30, 3.4); b.push(); b.move(0, 0.9, 9.42); b.pitch(-lean); rough(b); hewn(b, R, -9.3, -4.35, 0.02, 3.36, 5, 1.35, 0.09); hewn(b, R, 4.35, 9.3, 0.02, 3.36, 5, 1.35, 0.09); b.pop();
      // pilasters with a round shield on each, the door between them, and the heavy plain pediment over it
      smooth(b, 1.04); for (const s of [-1, 1]) { b.box(s * 3.2 - 0.95, 0.5, 8.9, s * 3.2 + 0.95, 3.2, 9.72, 'y'); shield(b, s * 3.2, 2.0, 9.72, 0.62, seg); }
      b.box(-4.35, 3.2, 8.9, 4.35, 3.62, 9.9, ''); b.push(); b.move(0, 3.62, 0); b.extrude([[-4.5, 0], [4.5, 0], [4.5, 0.18], [0, 1.2], [-4.5, 0.18]], [], 8.8, 10.15, {}); b.pop(); smooth(b, 0.86); b.box(-2.25, 0.3, 8.9, -1.35, 3.2, 9.5, 'y'); b.box(1.35, 0.3, 8.9, 2.25, 3.2, 9.5, 'y'); b.box(-1.35, 2.75, 8.9, 1.35, 3.2, 9.5, '');
      bronze(b, 0.9); b.box(-1.35, 0, 8.9, 1.35, 2.75, 9.12, 'y'); for (const s of [-0.67, 0.67]) for (const y of [0.75, 1.95]) b.taper(s - 0.5, y - 0.48, 9.12, s + 0.5, y + 0.48, 9.18, 0.04, 0, ''); });
    // forty shields in a band, under a deep cornice
    smooth(b, 0.98); round(b, [[8.8, 4.82], [8.66, 7.3]]); round(b, [[8.66, 7.3], [8.72, 7.34], [8.72, 7.5], [8.95, 7.62], [9.18, 7.86], [9.22, 8.22], [8.75, 8.36]]); four(b, _ => { for (let i = 0; i < 10; i++) shield(b, -7.65 + i * 1.7, 6.06, 8.72, 0.7, seg); });
    // the shaft draws in with a long curve, then goes up in rough stone round smooth panels meant for writing
    smooth(b); round(b, [[8.75, 8.36], [8.42, 8.8], [8.18, 9.3], [8.02, 9.85], [7.95, 10.3]]);
    const A = 7.9, B = 7.5, y0 = 10.3, y1 = 20.0, tilt = Math.atan2(A - B, y1 - y0), sill = 14.0;
    smooth(b, 0.9); round(b, [[A - 0.05, y0], [A - 0.05 - (A - B) * (sill - y0) / (y1 - y0), sill]]);
    four(b, _ => { b.push(); b.move(0, y0, A - 0.05); b.pitch(-tilt); rough(b); const HH = y1 - y0; hewn(b, R, -7.75, -5.15, 0, sill - y0, 5, 1.3, 0.1); hewn(b, R, 5.15, 7.75, 0, sill - y0, 5, 1.3, 0.1); hewn(b, R, -7.62, -5.0, sill - y0 + 0.36, HH, 7, 1.3, 0.1); hewn(b, R, 5.0, 7.62, sill - y0 + 0.36, HH, 7, 1.3, 0.1);
      smooth(b, 1.05); for (let i = -1; i <= 1; i++) { b.box(i * 3.4 - 1.6, 0.35, 0, i * 3.4 + 1.6, 3.35, 0.13, 'z'); b.quad(i * 3.4 - 1.35, 0.6, 0.135, i * 3.4 + 1.35, 0.6, 0.135, i * 3.4 + 1.35, 3.1, 0.135, i * 3.4 - 1.35, 3.1, 0.135); } b.pop(); });
    smooth(b); round(b, [[7.74, sill], [7.98, sill + 0.08], [8.0, sill + 0.28], [7.76, sill + 0.36]]);
    // the loggia: a deep balcony behind four square piers on each side, grooved like the blocks of a Doric frieze
    four(b, _ => {
      const f = 7.66, y = sill + 0.36, h = 4.75, back = 5.2, e = 5.0; smooth(b, 0.8); b.quad(-e, y, back, e, y, back, e, y + h, back, -e, y + h, back); b.quad(-e, y, f, -e, y, back, -e, y + h, back, -e, y + h, f); b.quad(e, y, back, e, y, f, e, y + h, f, e, y + h, back); b.quad(-e, y, f, e, y, f, e, y, back, -e, y, back); b.quad(-e, y + h, back, e, y + h, back, e, y + h, f, -e, y + h, f);
      for (let i = -1; i <= 1; i++) { const x = i * 2.9; dark(b, 1); b.quad(x - 0.85, y + 0.6, back + 0.02, x + 0.85, y + 0.6, back + 0.02, x + 0.85, y + 3.9, back + 0.02, x - 0.85, y + 3.9, back + 0.02); b.set('pane'); b.tint(0.6); b.quad(x - 0.78, y + 0.68, back + 0.04, x + 0.78, y + 0.68, back + 0.04, x + 0.78, y + 3.82, back + 0.04, x - 0.78, y + 3.82, back + 0.04); bronze(b, 0.7); for (const v of [-0.27, 0.27]) b.box(x + v - 0.03, y + 0.6, back, x + v + 0.03, y + 3.9, back + 0.1, 'yYz'); for (const v of [1.7, 2.8]) b.box(x - 0.85, y + v, back, x + 0.85, y + v + 0.06, back + 0.1, 'z'); }
      smooth(b, 1.04); for (const x of [-4.4, -1.47, 1.47, 4.4]) { const w = 0.54; b.box(x - w - 0.08, y, f - 1.12, x + w + 0.08, y + 0.3, f + 0.06, 'y'); const g = [-w, -w * 0.55, -w * 0.28, w * 0.28, w * 0.55, w], d = [0, -0.09, 0, -0.09, 0]; b.box(x - w, y + 0.3, f - 1.06, x + w, y + h - 0.62, f - 0.1, 'yYZ'); for (let i = 0; i < 5; i++) { const a = x + g[i], c = x + g[i + 1], z = f + d[i]; b.quad(a, y + 0.3, z, c, y + 0.3, z, c, y + h - 0.62, z, a, y + h - 0.62, z); if (i < 4) { const z2 = f + d[i + 1]; if (z2 < z) b.quad(c, y + 0.3, z, c, y + 0.3, z2, c, y + h - 0.62, z2, c, y + h - 0.62, z); else b.quad(c, y + 0.3, z, c, y + 0.3, z2, c, y + h - 0.62, z2, c, y + h - 0.62, z); } } b.quad(x - w, y + 0.3, f - 0.1, x - w, y + 0.3, f, x - w, y + h - 0.62, f, x - w, y + h - 0.62, f - 0.1); b.quad(x + w, y + 0.3, f, x + w, y + 0.3, f - 0.1, x + w, y + h - 0.62, f - 0.1, x + w, y + h - 0.62, f);
        b.box(x - w - 0.03, y + h - 0.62, f - 1.1, x + w + 0.03, y + h - 0.5, f + 0.03, ''); b.box(x - w - 0.09, y + h - 0.42, f - 1.15, x + w + 0.09, y + h - 0.3, f + 0.08, ''); b.box(x - w, y + h - 0.5, f - 1.06, x + w, y + h - 0.42, f, 'yY'); b.box(x - w - 0.18, y + h - 0.3, f - 1.2, x + w + 0.18, y + h, f + 0.16, 'Y'); }
      smooth(b, 0.95); for (let i = -1; i <= 1; i++) { const x = i * 2.935; b.box(x - 0.93, y, f - 0.75, x + 0.93, y + 0.95, f - 0.45, 'y'); b.box(x - 0.93, y + 0.95, f - 0.8, x + 0.93, y + 1.08, f - 0.4, ''); } });
    // what the piers carry, the brackets under the balcony, and the balcony itself
    smooth(b); const e0 = sill + 0.36 + 4.75; four(b, _ => { b.quad(-7.66, e0, 7.62, 7.66, e0, 7.62, 7.6, e0 + 0.9, 7.58, -7.6, e0 + 0.9, 7.58); b.quad(-7.66, 18.4, 7.55, -5.0, 18.4, 7.55, -5.0, e0, 7.6, -7.66, e0, 7.6); b.quad(5.0, 18.4, 7.55, 7.66, 18.4, 7.55, 7.66, e0, 7.6, 5.0, e0, 7.6); });
    round(b, [[7.58, e0 + 0.9], [7.72, e0 + 0.94], [7.76, e0 + 1.1], [7.66, e0 + 1.16], [7.66, e0 + 1.62], [7.8, e0 + 1.68], [7.86, 21.2], [8.36, 21.3], [8.42, 21.42], [8.42, 21.8]]);
    four(b, _ => { for (let i = 0; i < 15; i++) { const x = -7.35 + i * 1.05; b.box(x - 0.24, 20.78, 7.6, x + 0.24, 21.26, 8.26, 'Y'); } }); pave(b, 1.02); top(b, 8.42, 21.8);
    four(b, _ => { smooth(b); b.box(-8.4, 21.78, 8.06, 8.4, 23.05, 8.4, 'y'); for (let i = 0; i < 6; i++) { const x = -6.75 + i * 2.7; smooth(b, 0.88); b.quad(x - 1.1, 22.05, 8.405, x + 1.1, 22.05, 8.405, x + 1.1, 22.8, 8.405, x - 1.1, 22.8, 8.405); } cope(b, 1.2); b.box(-8.46, 23.05, 8.0, 8.46, 23.2, 8.48, ''); smooth(b); b.box(7.75, 21.78, 7.75, 8.5, 23.42, 8.5, 'y'); });
    // the block the statue stands on, with a small door out to the balcony on each side
    smooth(b, 0.98); round(b, [[6.95, 21.7], [6.95, 22.3], [6.85, 22.4], [6.72, 26.1], [6.85, 26.2], [7.05, 26.45], [7.05, 26.72], [6.5, 26.9]]); four(b, _ => { smooth(b, 1.03); b.box(-1.25, 21.8, 6.6, -0.75, 24.3, 7.08, 'y'); b.box(0.75, 21.8, 6.6, 1.25, 24.3, 7.08, 'y'); b.push(); b.move(0, 24.3, 0); b.extrude([[-1.4, 0], [1.4, 0], [1.4, 0.22], [0, 0.85], [-1.4, 0.22]], [], 6.5, 7.2, {}); b.pop(); bronze(b, 0.8); b.box(-0.75, 21.8, 6.6, 0.75, 24.3, 6.98, 'y'); b.set('pane'); b.tint(0.8); b.quad(-0.5, 23, 6.99, 0.5, 23, 6.99, 0.5, 24.1, 6.99, -0.5, 24.1, 6.99); smooth(b, 0.92); for (const s of [-1, 1]) for (const x of [2.7, 5.1]) b.box(s * x - 1.0, 22.8, 6.6, s * x + 1.0, 25.7, 6.87, ''); });
    smooth(b, 0.95); round(b, [[6.5, 26.9], [6.36, 27.0], [6.36, 27.5]]); copper(b, 0.92); round(b, [[6.3, 27.5], [6.22, 28.1], [6.1, 28.3]]); top(b, 6.1, 28.3);
    b.pop(); deck(T, -8.1, 8.1, -8.1, 8.1, DECK); loop(T, sq(9.62), ONE + 0.5, TWO + 3); loop(T, sq(6.98), DECK - 1, DECK + 3); loop(T, sq(8.03), DECK - 1, DECK + 3);
  }
  // a round shield with a rim and a boss, facing out from (x, y, z)
  function shield(b, x, y, z, r, n) { at(b, x, y, z, _ => { b.pitch(PI / 2); b.lathe([[r, -0.04], [r, 0.09], [r * 0.93, 0.13], [r * 0.84, 0.10], [r * 0.80, 0.05], [r * 0.5, 0.10], [r * 0.26, 0.16], [r * 0.2, 0.22], [0.001, 0.25]], n); }); }

  /* ==================== Liberty Enlightening the World ==================== */
  // the top of her head, round the room in the crown: a piece of its own, put away while you are in there (inside.js, place.js)
  const head = (x, y, z) => { if (y < 29.6 || Math.hypot(x - 0.3, z - 0.9) > 3.4) return false; const c = Math.cos(33 * PI / 180), s = Math.sin(33 * PI / 180), X = (x - 0.3) / 0.94, Y = y - 32.54, Z = z - 1.2, v = Y * c - Z * s, w = (Y * s + Z * c) / 1.08; return !(Math.abs(v - 0.05) < 0.3 && Math.hypot(X, w) > 2.42); };
  function lady(T, b) {
    b = (T.cells['front:lady'] = { w: new EX.Walls(), b: new K.Builder(T.detail) }).b; stand(b, CX, CY, HEEL, DEG); copper(b, 1.02); P.mesh(b, 'liberty', 'patina', head); b.set('gold'); b.tint(0.84, 0.82, 0.78); P.mesh(b, 'flame', 'gold'); b.pop();
    b = (T.cells['front:head'] = { w: new EX.Walls(), b: new K.Builder(T.detail) }).b; stand(b, CX, CY, HEEL, DEG); copper(b, 1.02); P.mesh(b, 'liberty', 'patina', (x, y, z) => !head(x, y, z)); b.pop();
  }
  L.liberty = T => { const b = T.cell(CX, CY).b; fort(T, b); levels(T, b); pedestal(T, b); lady(T, T.cell(CX, CY).b); };
  Object.assign(L, { LI: { CX, CY, DEG, F, H, STAR, ROOF, ONE, TWO, DECK, HEEL, deck, line, loop } });
  L.museum = L.museum || (() => {}); L.tent = L.tent || (() => {}); L.landing = L.landing || (() => {});
})(typeof self !== 'undefined' ? self : this);
