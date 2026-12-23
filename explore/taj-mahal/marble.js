/*
 * Explore, the Taj Mahal: the parts its buildings share (see explore/ in README.md): pointed and many-lobed arches, the deep
 * niches behind them, onion domes with a lotus on top, kiosks on eight columns, thin shafts that end in a bud, eaves, parapets and
 * balconies. The masons used the same few shapes at every size, in white marble and in red sandstone, and so does this. Runs in
 * the Web Worker before the rest of the place's files; they find it as EX.landmarks.TAJ.
 *
 * Metres east (x) and north (y) of the middle of the tomb; heights above the garden's walks. The numbers for the ground
 * (terrace, plinth, garden) are the same ones as in .github/scripts/explore/table_ta.py.
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, P = EX.parts, K = G.ASKit, PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
  L.extra = [];
  const J = L.TAJ = { TERRACE: 1.25, PLINTH: 7.2, BANK: -7.6, WL: -11.2, TY0: -57.4, TY1: 54.5, HX: 150.42, GY0: -353.7, GATE: [-387.7, -353.7], FY0: -511.2, FORE: 0.3 };
  J.CY = (J.TY0 + J.GY0) / 2;
  const clamp = K.clamp, lerp = K.lerp;

  // a set of its own for a big building, so that it is drawn or skipped as a whole
  J.cell = (T, id, far) => (T.cells[id] || (T.cells[id] = { w: new EX.Walls(), b: new K.Builder(far ? 0 : T.detail), far })).b;
  // what things are made of: white marble, red sandstone, gilded bronze
  const white = J.white = (b, v) => { v = v || 1; b.set('makrana'); return b.tint(0.66 * v, 0.648 * v, 0.628 * v); };
  const red = J.red = (b, v) => { v = v || 1; b.set('agra'); return b.tint(v, v, v); };
  const gold = J.gold = b => b.set('gold').tint(0.9, 0.86, 0.8);
  const black = J.black = b => b.set('makrana').tint(0.10, 0.096, 0.096);

  /* ---------- arches ---------- */
  // the arch of the whole place: round at the shoulders, then nearly straight up to a point
  const arch = J.arch = (w, h, x, y, o) => Object.assign({ x: x || 0, y: y || 0, w, h, type: 'four', rise: w * 0.565, r1: 0.24, phi: 36 }, o);
  // the same arch cut into lobes along its head
  J.lobes = (w, h, x, y, n) => {
    const a = arch(w, h), H = K.Arch(a).head(28), S = [0]; for (let i = 1; i < H.length; i++) S.push(S[i - 1] + Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1])); const L0 = S[S.length - 1]; n = n || 9;
    const at = s => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [lerp(H[i - 1][0], H[i][0], t), lerp(H[i - 1][1], H[i][1], t)]; }, p = [[-w / 2, 0], [w / 2, 0]];
    for (let k = 0; k < n; k++) { const a0 = at(L0 * k / n), a1 = at(L0 * (k + 1) / n), dx = a1[0] - a0[0], dy = a1[1] - a0[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l, m = 5, q = 0.36 * l; for (let i = k ? 1 : 0; i <= m; i++) { const u = i / m, e = Math.sin(PI * u) * q * (k === (n - 1) / 2 ? 0.7 : 1); p.push([a0[0] + dx * u + nx * e, a0[1] + dy * u + ny * e]); } }
    return p.map(q => [q[0] + (x || 0), q[1] + (y || 0)]);
  };
  // a flat plate with holes: outline and holes as lists of points, its face at z = 0
  J.plate = (b, out, holes, t, o) => b.extrude(out, holes, -t, 0, Object.assign({ sides: false, holeTint: 0.94 }, o));
  const rect = J.rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // a raised or sunken border round a rectangle on a wall, w wide, its outer edge at the rectangle
  const frame = J.frame = (b, x0, y0, x1, y1, w, z, foot) => { const q = z || 0.05, f = foot === undefined ? w : foot; b.box(x0, y0, 0, x0 + w, y1, q, 'zy'); b.box(x1 - w, y0, 0, x1, y1, q, 'zy'); b.box(x0 + w, y1 - w, 0, x1 - w, y1, q, 'zxX'); if (f) b.box(x0 + w, y0, 0, x1 - w, y0 + f, q, 'zxXy'); };
  // a moulding that follows an arch's edge
  J.archRim = (b, a, w, z, seg) => { const p = K.openingPts(a, seg || 14), q = K.offsetPts(p, w); for (let i = 1; i < p.length - 0; i++) { const j = (i + 1) % p.length; if (i === 0) continue; const A = p[i], B = p[j], C = q[j], D = q[i]; if (j === 0) { b.quad(A[0], A[1], z, D[0], D[1], z, C[0], C[1], z, B[0], B[1], z); b.quad(D[0], D[1], 0, C[0], C[1], 0, C[0], C[1], z, D[0], D[1], z); continue; } b.quad(D[0], D[1], z, C[0], C[1], z, B[0], B[1], z, A[0], A[1], z); b.quad(D[0], D[1], 0, C[0], C[1], 0, C[0], C[1], z, D[0], D[1], z); b.quad(A[0], A[1], z, B[0], B[1], z, B[0], B[1], -0.02, A[0], A[1], -0.02); } };

  /* ---------- the deep niche behind a big arch ---------- */
  // Its mouth is the arch a in the plane z = 0. plan: half its outline on the floor from the mouth back, [[x, z], ...], ending at the middle
  // of the back wall's right end; the vault over it follows the arch all the way in. o: { wall(b), vault(b), dado, back(b, half width, height to
  // the springing): what is on the back wall, side(b, len, h): what is on each slanting wall }
  J.niche = (b, a, plan, o) => {
    const A = K.Arch(a), hw = a.w / 2, sp = A.spring, R = plan.slice(), Lh = R.map(p => [-p[0], p[1]]).reverse(), pts = R.concat(Lh), zc = o.zc === undefined ? -0.35 : o.zc; b.push(); b.move(a.x, a.y, 0);
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.01) continue; o.wall(b);
      // seen from inside: right end first
      const back = i === R.length - 1, slant = i > 0 && !back && i < pts.length - 2; b.push(); b.move(q[0], 0, q[1]); b.turn(Math.atan2(-(p[1] - q[1]), p[0] - q[0])); const holes = back && o.holes ? o.holes(l, sp) : slant && o.sideHoles ? o.sideHoles(l, sp) : []; b.extrude(rect(0, 0, l, sp), holes, -(o.t || 0.4), 0, { sides: false, holeTint: 0.8 });
      if (back && o.back) o.back(b, l, sp); if (slant && o.side) o.side(b, l, sp); b.pop(); }
    // the vault: the same outline drawn in and up along the arch
    o.vault(b); const n = b.detail > 1 ? 14 : 8, hs = []; for (let i = 0; i <= n; i++) { const y = lerp(0, a.h - sp, Math.sin(i / n * PI / 2)); hs.push([sp + y, i === n ? 0 : Math.max(0, (() => { let lo = 0, hi = hw; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (A.yAt(m) > sp + y) lo = m; else hi = m; } return lo; })() / hw)]); }
    const V = (p, h) => [p[0] * h[1], h[0], zc + (p[1] - zc) * h[1]]; for (let k = 0; k < n; k++) for (let i = 0; i < pts.length - 1; i++) { const p = V(pts[i], hs[k]), q = V(pts[i + 1], hs[k]), r = V(pts[i + 1], hs[k + 1]), s = V(pts[i], hs[k + 1]); if (k === n - 1) b.tri(...q, ...p, ...s); else b.quad(...q, ...p, ...s, ...r); }
    // the floor
    if (o.floor) { o.floor(b); for (let i = 1; i < pts.length - 1; i++) b.tri(pts[0][0], 0.02, pts[0][1], pts[i][0], 0.02, pts[i][1], pts[i + 1][0], 0.02, pts[i + 1][1]); } b.pop();
  };

  /* ---------- domes ---------- */
  const ONION = [[0.885, 0], [0.945, 0.055], [0.985, 0.13], [1.0, 0.21], [0.988, 0.30], [0.945, 0.40], [0.87, 0.505], [0.76, 0.61], [0.62, 0.715], [0.465, 0.81], [0.32, 0.885], [0.20, 0.94], [0.115, 0.977], [0.06, 1.0]];
  // the outline drawn smoothly: n steps
  const curve = J.curve = (Q, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n * (Q.length - 1), k = Math.min(Q.length - 2, Math.floor(t)), u = t - k, p0 = Q[Math.max(0, k - 1)], p1 = Q[k], p2 = Q[k + 1], p3 = Q[Math.min(Q.length - 1, k + 2)], f = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * u * u * u); o.push([f(0), f(1)]); } return o; };
  // petals lying on a surface of revolution: prof(t) -> [r, y] for t from 0 at the petals' points to 1 at their roots
  J.petals = (b, prof, n, out, o) => { o = o || {}; const m = b.detail > 1 ? 7 : 4, wd = t => Math.sqrt(Math.max(0, Math.sin(PI * Math.min(1, 0.52 * Math.pow(t, 0.62))))); for (let i = 0; i < n; i++) { const a0 = (i + (o.off || 0)) / n * TAU, h = PI / n * 0.97; let pr = null; for (let k = 0; k <= m; k++) { const t = k / m, [r, y] = prof(t), w = h * wd(t), e = out * (0.35 + 0.65 * Math.sin(PI * Math.min(1, t * 0.9 + 0.1))), row = [-1, -0.5, 0, 0.5, 1].map(q => { const a = a0 + q * w, rr = r + e * (1 - 0.75 * q * q) + 0.004; return [Math.sin(a) * rr, y, Math.cos(a) * rr]; }); if (pr) for (let q = 0; q < 4; q++) (o.up ? b.quad(...pr[q], ...pr[q + 1], ...row[q + 1], ...row[q]) : b.quad(...pr[q], ...pr[q + 1], ...row[q + 1], ...row[q])); pr = row; } } };
  // gilded: balls and vases on a spike, h tall, standing on y = 0; moon: a crescent near the top
  J.finial = (b, h, moon, key) => {
    b.push(); b.scale(h); key ? key(b) : gold(b); const s = b.detail > 1 ? 18 : 10; b.lathe(curve([[0.075, 0], [0.05, 0.02], [0.030, 0.045], [0.034, 0.07], [0.105, 0.13], [0.108, 0.17], [0.06, 0.225], [0.022, 0.26], [0.03, 0.29], [0.064, 0.33], [0.060, 0.365], [0.022, 0.40], [0.016, 0.45], [0.045, 0.49], [0.044, 0.52], [0.016, 0.555], [0.012, 0.62], [0.026, 0.655], [0.012, 0.69], [0.009, 0.8], [0.002, 1.0]], b.detail > 1 ? 60 : 30), s);
    if (moon) { const p = []; for (let i = 0; i <= 14; i++) { const a = -PI * 0.92 + i / 14 * PI * 0.84; p.push([Math.cos(a) * 0.085, 0.80 + Math.sin(a) * 0.085]); } for (let i = 14; i >= 0; i--) { const a = -PI * 0.92 + i / 14 * PI * 0.84; p.push([Math.cos(a) * 0.066, 0.818 + Math.sin(a) * 0.072]); } b.extrude(p, [], -0.008, 0.008, { back: true }); } b.pop();
  };
  // an onion dome on y = 0. o: { r: at its widest, h, paint, seg, lotus: how many petals on top, finial: its height, moon, spike(b): what the spike is made of }
  J.onion = (b, o) => {
    const paint = o.paint || white, seg = o.seg || (b.detail > 1 ? 40 : 20), Q = o.prof || ONION, C = curve(Q, o.steps || (b.detail > 1 ? 26 : 14)); paint(b); b.lathe(C.map(q => [q[0] * o.r, q[1] * o.h]), seg);
    const on = y => { let i = 1; while (i < C.length - 1 && C[i][1] < y) i++; const t = clamp((y - C[i - 1][1]) / (C[i][1] - C[i - 1][1] || 1), 0, 1); return [lerp(C[i - 1][0], C[i][0], t) * o.r, y * o.h]; };
    if (o.lotus) { const y0 = o.lo || 0.845; paint(b); b.tint(b.cr / 255 * 0.97, b.cg / 255 * 0.97, b.cb / 255 * 0.97); J.petals(b, t => on(lerp(y0, 0.965, t)), o.lotus, o.r * 0.022); J.petals(b, t => on(lerp(y0 + 0.05, 0.98, t)), o.lotus, o.r * 0.034, { off: 0.5 }); const r1 = o.r * 0.105; b.lathe(curve([[r1 * 1.15, o.h * 0.962], [r1 * 1.5, o.h * 0.975], [r1 * 1.42, o.h * 0.993], [r1 * 0.8, o.h * 1.004], [r1 * 0.72, o.h * 1.012], [0.001, o.h * 1.014]], 12), Math.max(12, seg >> 1)); }
    if (o.finial) { b.push(); b.move(0, o.h * 0.985, 0); J.finial(b, o.finial, o.moon, o.spike); b.pop(); }
  };

  /* ---------- columns, eaves, kiosks ---------- */
  // a slim column with a leafy foot and a capital that spreads: h tall, r thick
  J.column = (b, r, h, paint, n) => { paint(b); const s = n || (b.detail > 1 ? 10 : 6); b.box(-r * 1.35, 0, -r * 1.35, r * 1.35, r * 0.9, r * 1.35, 'y'); b.lathe([[r * 1.25, r * 0.9], [r * 1.38, r * 1.5], [r * 0.98, r * 2.3], [r * 0.86, r * 2.7], [r * 0.95, h * 0.45], [r * 0.80, h - r * 3.0], [r * 0.95, h - r * 2.8], [r * 0.82, h - r * 2.5], [r * 1.25, h - r * 1.3], [r * 1.45, h - r * 0.9]], s); b.box(-r * 1.5, h - r * 0.95, -r * 1.5, r * 1.5, h, r * 1.5, ''); };
  // a sloping eave of thin slabs round a regular polygon with n sides: r from the middle to the wall's corners, out: how far it reaches
  J.eave = (b, n, r, y, out, o) => { o = o || {}; const rot = o.rot === undefined ? PI / n : o.rot, d = out * (o.drop || 0.42), k = 1 / Math.cos(PI / n), t = 0.07 + out * 0.02, r1 = r + out * k; for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, c = a + TAU / n, S = Math.sin, C = Math.cos, V = (q, h, e) => [S(e) * q, h, C(e) * q]; b.quad(...V(r1, y - d, a), ...V(r1, y - d, c), ...V(r, y, c), ...V(r, y, a)); b.quad(...V(r1, y - d - t, a), ...V(r1, y - d - t, c), ...V(r1, y - d, c), ...V(r1, y - d, a)); b.quad(...V(r, y - t * 1.6, a), ...V(r, y - t * 1.6, c), ...V(r1, y - d - t, c), ...V(r1, y - d - t, a)); } };
  // the same along a straight wall
  J.eaveRun = (b, x0, x1, y, out, drop) => { const d = out * (drop || 0.42), t = 0.08; b.quad(x0, y - d, out, x1, y - d, out, x1, y, 0, x0, y, 0); b.quad(x0, y - d - t, out, x1, y - d - t, out, x1, y - d, out, x0, y - d, out); b.quad(x0, y - 2 * t, 0, x1, y - 2 * t, 0, x1, y - d - t, out, x0, y - d - t, out); b.tri(x1, y - d - t, out, x1, y - 2 * t, 0, x1, y, 0); b.tri(x1, y - d - t, out, x1, y, 0, x1, y - d, out); b.tri(x0, y, 0, x0, y - 2 * t, 0, x0, y - d - t, out); b.tri(x0, y - d, out, x0, y, 0, x0, y - d - t, out); };
  // brackets under it
  J.brackets = (b, x0, x1, y, out, step) => { const n = Math.max(1, Math.round((x1 - x0) / step)), s = (x1 - x0) / n, h = out * 0.95, w = 0.075 + out * 0.02; for (let i = 0; i <= n; i++) { const x = x0 + s * i, p = [[0, y - h * 1.25], [out * 0.10, y - h * 1.2], [out * 0.22, y - h * 0.9], [out * 0.30, y - h * 0.62], [out * 0.55, y - h * 0.52], [out * 0.72, y - h * 0.36], [out * 0.78, y - h * 0.12], [out * 0.78, y], [0, y]]; b.run(p, x - w, x + w); } };
  // an open kiosk on eight columns with a dome, standing on y = 0. r: from the middle to a column, h: the columns with their arches
  // o: { paint, dome: { r, h, paint, lotus, finial }, eave, rail: a low screen between the columns this high, n: sides, floor }
  J.chhatri = (b, r, h, o) => {
    o = o || {}; const n = o.n || 8, paint = o.paint || white, cw = r * (o.col || 0.085), side = 2 * r * Math.sin(PI / n), D = o.dome || {}, th = cw * 1.1, det = b.detail; paint(b); if (o.step !== 0) { const s = o.step || 0.28; b.prism(n, r * 1.22, r * 1.2, 0, s, PI / n, 'Y'); b.move(0, s, 0); }
    for (let i = 0; i < n; i++) {
      const a = PI / n + i / n * TAU; b.push(); b.move(Math.sin(a) * r, 0, Math.cos(a) * r); b.turn(a); J.column(b, cw, h * 0.66, paint, det > 1 ? 10 : 5); paint(b); b.box(-cw * 1.1, h * 0.66, -cw * 1.1, cw * 1.1, h, cw * 1.1, 'yY'); b.pop();
      b.push(); b.turn(a + PI / n); b.move(0, 0, r * Math.cos(PI / n)); const w = side - cw * 1.6, hh = h * 0.93; paint(b);
      if (det > 0) { const op = J.lobes(w, hh - h * 0.40, 0, h * 0.40, det > 1 ? 9 : 5); b.extrude([[-side / 2, h * 0.64], [-w / 2, h * 0.64], ...op.slice(2).reverse().filter(q => q[1] > h * 0.641), [w / 2, h * 0.64], [side / 2, h * 0.64], [side / 2, h], [-side / 2, h]], [], -th, th, { back: true }); }
      else { const p = K.openingPts(arch(w, hh), 6).slice(2).filter(q => q[1] > h * 0.641); b.extrude([[-side / 2, h * 0.64], ...p.reverse(), [side / 2, h * 0.64], [side / 2, h], [-side / 2, h]], [], -th, th, { back: true }); }
      if (o.rail) { b.set('jali'); b.tint(0.95); b.box(-w / 2, 0.06, -0.05, w / 2, o.rail - 0.1, 0.05, 'xXyY'); paint(b); b.box(-w / 2, o.rail - 0.1, -0.08, w / 2, o.rail, 0.08, 'xX'); } b.pop();
    }
    paint(b); const e = o.eave || r * 0.36, y1 = h; b.prism(n, r * 1.10, r * 1.10, y1, y1 + r * 0.05, PI / n, 'y'); J.eave(b, n, r * 1.10, y1 + r * 0.17, e, {}); b.prism(n, r * 1.10, r * 1.10, y1 + r * 0.05, y1 + r * 0.42, PI / n, 'Y'); b.prism(n, r * 1.15, r * 1.15, y1 + r * 0.42, y1 + r * 0.48, PI / n, 'yY');
    const R = D.r || r * 0.99, y2 = y1 + r * 0.48; (D.paint || paint)(b); b.lathe([[R * 0.93, y2], [R * 0.93, y2 + R * 0.20], [R * 0.97, y2 + R * 0.23], [R * 0.97, y2 + R * 0.30], [R * 0.885, y2 + R * 0.33]], det > 1 ? 28 : 14); b.push(); b.move(0, y2 + R * 0.33, 0); J.onion(b, Object.assign({ r: R, h: R * 1.42, paint: D.paint || paint, seg: det > 1 ? 28 : 14, steps: det > 1 ? 18 : 10, lotus: det > 0 ? 14 : 0, lo: 0.80, finial: R * 0.85 }, D, { r: R })); b.pop();
    // its ceiling, for people who look up
    (D.paint || paint)(b); b.prism(n, r * 1.02, r * 1.02, y1 - 0.02, y1, PI / n, 'y'); return y2 + R * 0.33 + (D.h || R * 1.42);
  };
  // a thin eight-sided shaft on a corner, with zigzags of black and yellow let into it, up past the parapet to a bud. y0 to y1: the shaft, top: the bud's height
  J.shaft = (b, x, z, r, y0, y1, top, o) => {
    o = o || {}; b.push(); b.move(x, 0, z); const p = o.paint || white; p(b); b.prism(8, r * 1.35, r * 1.28, y0, y0 + r * 1.5, PI / 8, 'Y'); b.lathe([[r * 1.25, y0 + r * 1.5], [r * 1.3, y0 + r * 2.0], [r, y0 + r * 2.8]], 8, true, PI / 8); if (o.plain) p(b); else b.set('chevron').tint(0.92); b.prism(8, r, r, y0 + r * 2.8, y1, PI / 8, ''); p(b);
    if (top) { b.push(); b.move(0, y1, 0); b.lathe(curve([[r, 0], [r * 1.25, top * 0.03], [r * 1.02, top * 0.07], [r * 0.95, top * 0.30], [r * 1.25, top * 0.34], [r * 0.8, top * 0.38], [r * 0.72, top * 0.43], [r * 1.5, top * 0.52], [r * 1.62, top * 0.60], [r * 1.18, top * 0.70], [r * 0.5, top * 0.79], [r * 0.24, top * 0.83], [r * 0.34, top * 0.87], [r * 0.12, top * 0.92], [0.004, top]], b.detail > 1 ? 34 : 18), b.detail > 1 ? 12 : 8); if (b.detail > 0) J.petals(b, t => [lerp(r * 1.60, r * 0.74, t), lerp(top * 0.60, top * 0.435, t)], 8, r * 0.16); b.pop(); } b.pop();
  };

  /* ---------- parapets ---------- */
  // the leaf-shaped battlement of Mughal buildings, w wide and h high, its foot on y = 0
  const leaf = (w, h) => [[-w * 0.5, 0], [w * 0.5, 0], [w * 0.5, h * 0.30], [w * 0.43, h * 0.45], [w * 0.36, h * 0.52], [w * 0.40, h * 0.62], [w * 0.33, h * 0.76], [w * 0.14, h * 0.90], [0, h], [-w * 0.14, h * 0.90], [-w * 0.33, h * 0.76], [-w * 0.40, h * 0.62], [-w * 0.36, h * 0.52], [-w * 0.43, h * 0.45], [-w * 0.5, h * 0.30]];
  // a solid parapet along x from x0 to x1, from y up h, with the battlements only carved on its face
  J.parapet = (b, x0, x1, y, h, t, paint, o) => {
    o = o || {}; paint(b); b.box(x0, y, -t, x1, y + h, 0, 'y'); b.box(x0, y + h * 0.02, 0, x1, y + h * 0.10, 0.07, 'zxX'); b.box(x0, y + h * 0.90, 0, x1, y + h, 0.08, 'zxX'); if (o.plain || b.detail < 1) return; const w = h * 0.52, n = Math.max(1, Math.round((x1 - x0 - 0.1) / (w * 1.08))), s = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { b.push(); b.move(x0 + s * (i + 0.5), y + h * 0.13, 0); (o.inlay || paint)(b); b.extrude(leaf(s * 0.86, h * 0.72), [], 0, 0.045, {}); b.pop(); }
  };
  // the same battlements standing free against the sky
  J.crenel = (b, x0, x1, y, h, t, paint) => { paint(b); const w = h * 0.86, n = Math.max(1, Math.round((x1 - x0) / w)), s = (x1 - x0) / n; b.box(x0, y, -t, x1, y + h * 0.22, 0, 'yxX'); for (let i = 0; i < n; i++) { b.push(); b.move(x0 + s * (i + 0.5), y + h * 0.22, 0); if (b.detail > 0) b.extrude(leaf(s * 0.92, h * 0.78), [], -t, 0, { back: true }); else b.box(-s * 0.42, 0, -t, s * 0.42, h * 0.6, 0, 'y'); b.pop(); } };

  // letters, flowers and borders let into the stone (art.js), in the builder's own frame: the middle at x, y, z
  J.art = (T, b, name, x, y, z, w, h, px, roll) => { b.push(); b.move(x, y, z); if (roll) b.roll(roll); P.label(T, b, 0, 0, 0, w, h, null, { art: name, px: px || 100 }); b.pop(); };
  // the two corners over an arch: a, and how far the frame above its point is
  J.spandrels = (T, b, a, name, z, px) => { const A = K.Arch(a), hw = a.w / 2, h = (a.h - A.spring) * 1.14; for (const s of [1, -1]) { b.push(); b.move(a.x + s * hw / 2, a.y + A.spring + h / 2, z); if (s < 0) b.scale(-1, 1, 1); P.label(T, b, 0, 0, 0, hw, h, null, { art: name, px: px || 90 }); b.pop(); } };

  /* ---------- light worked out beforehand, for the rooms no daylight reaches ---------- */
  // cuts every triangle of a builder down to `step` metres and darkens each corner by lit(x, y, h, nx, ny, nz) (on the map); keep: surfaces left as they are
  J.bake = (b, lit, step, keep) => {
    Object.keys(b.bufs).forEach(key => {
      const B = b.bufs[key]; if (keep && keep.includes(key)) return; const p = B.p, nr = B.nr, uv = B.uv, c = B.c, out = new K.Builder(b.detail); out.set(key); const O = out.buf, put = v => { O.need(1); const n = O.n; O.p.set(v.p, n * 3); O.nr.set(v.n, n * 3); O.uv.set(v.u, n * 2); const l = lit(v.p[0], -v.p[2], v.p[1], v.n[0], -v.n[2], v.n[1]); O.c[n * 4] = clamp(v.c[0] * l, 0, 255); O.c[n * 4 + 1] = clamp(v.c[1] * l, 0, 255); O.c[n * 4 + 2] = clamp(v.c[2] * l, 0, 255); O.c[n * 4 + 3] = v.c[3]; O.n = n + 1; };
      const mid = (a, d) => ({ p: [0, 1, 2].map(i => (a.p[i] + d.p[i]) / 2), n: (() => { const q = [0, 1, 2].map(i => a.n[i] + d.n[i]), l = Math.hypot(...q) || 1; return q.map(v => v / l); })(), u: [(a.u[0] + d.u[0]) / 2, (a.u[1] + d.u[1]) / 2], c: a.c }), dist = (a, d) => Math.hypot(a.p[0] - d.p[0], a.p[1] - d.p[1], a.p[2] - d.p[2]);
      const cut = (a, d, e, k) => { const x = dist(a, d), y = dist(d, e), z = dist(e, a), m = Math.max(x, y, z); if (m <= step || k > 9) { put(a); put(d); put(e); return; } if (m === x) { const q = mid(a, d); cut(a, q, e, k + 1); cut(q, d, e, k + 1); } else if (m === y) { const q = mid(d, e); cut(a, d, q, k + 1); cut(a, q, e, k + 1); } else { const q = mid(e, a); cut(a, d, q, k + 1); cut(q, d, e, k + 1); } };
      for (let i = 0; i < B.n; i += 3) { const v = j => ({ p: [p[j * 3], p[j * 3 + 1], p[j * 3 + 2]], n: [nr[j * 3], nr[j * 3 + 1], nr[j * 3 + 2]], u: [uv[j * 2], uv[j * 2 + 1]], c: [c[j * 4], c[j * 4 + 1], c[j * 4 + 2], c[j * 4 + 3]] }); cut(v(i), v(i + 1), v(i + 2), 0); }
      b.bufs[key] = O;
    });
    b.set(b.key);
  };
})(typeof self !== 'undefined' ? self : this);
