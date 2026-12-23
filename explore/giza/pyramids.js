/*
 * Explore, Giza: the pyramids, laid course by course (see explore/ in README.md). Runs in the Web Worker after parts.js.
 *
 * Every pyramid is a stack of courses. Each side of each course is a row of blocks of its own lengths, set a little further
 * in or out than its neighbours, chipped at the edge and coloured by itself; some are missing. Behind them stands a dark,
 * plain core, which is what you see in the gaps. The blocks go straight into the finished form (EX.Raw in build.js): there
 * are more than a hundred thousand of them.
 *
 * Metres east (x) and north (y) of the middle of the Great Pyramid, heights above its foot. A side is 0 north, 1 east,
 * 2 south, 3 west; along it u runs to the right of someone looking at it, and d is how far out from the middle.
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, P = EX.parts, K = G.ASKit, S = EX.surf, PI = Math.PI, N = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const X = L.extra = L.extra || [], GZ = L.GIZA = {}, noise = (x, y) => K.vnoise(x + 300.5, y + 300.5) - 0.5, clamp = K.clamp;
  const lin = c => c.map(v => Math.pow(v, 2.2));

  // course heights that add up to h: big at the foot, small at the top, with the odd tall one in between as the builders found it
  const courses = GZ.courses = (h, n, seed, big) => { const R = K.RNG(seed), a = []; for (let i = 0; i < n; i++) { const f = i / n; a.push((0.62 + (big - 0.62) * Math.exp(-i / (n * 0.055)) + 0.16 * Math.exp(-f * 3)) * (0.9 + 0.2 * R()) * (i % 31 === 4 && i > 9 ? 1.5 : i % 31 === 5 && i > 9 ? 1.28 : 1)); } const t = a.reduce((s, v) => s + v, 0); return a.map(v => v * h / t); };

  /*
   * o: { x, y: the middle, a, b: half its sides, g: the level of its foot, list: the courses' heights, out(h, u, k): how far
   * out the stone stands at height h on side k, len: how long a block is for its height, key, tone(R, h, u, k): a block's colour, rough: how
   * uneven, gone: the share of blocks missing, near: up to what height the blocks are drawn with worn corners, gap(k, y0, y1): a stretch [u0, u1] to leave out }
   */
  GZ.stack = (T, o) => {
    const R = K.RNG(o.seed || 1), lay = S.layer[o.key || 'core'], z = S.SIZES[o.key || 'core'], det = T.detail, raws = {}, merge = det > 1 ? 1 : det > 0 ? 1.45 : 2.3, rough = o.rough === undefined ? 0.07 : o.rough;
    const raw = (x, y) => { const id = Math.floor((x + 2000) / 80) + '_' + Math.floor((y + 2000) / 80); return raws[id] || (raws[id] = (T.cells['pyr:' + o.id + id] = { w: new EX.Walls(), raw: new EX.Raw(8192) }).raw); };
    let y0 = o.from || 0; const side = k => { const n = N[k], t = [-n[1], n[0]]; return { n, t, w: k % 2 ? o.b : o.a }; }, F = [0, 1, 2, 3].map(side), list = o.list, dk = o.dark || 0.42;
    let B, kn, kt; const pt = (u, d) => [o.x + kt[0] * u + kn[0] * d, o.y + kt[1] * u + kn[1] * d];
    // one face from four corners [u, d, h], a normal (along, out, up) at each pair of corners, and its colour top and bottom
    const face = (a, b, c, d, n0, n1, c0, c1, ou, ov, flat) => { const q = [a, b, c, d]; for (let i = 0; i < 4; i++) { const p = q[i], n = i < 2 ? n0 : n1, m = i < 2 ? c0 : c1, w = pt(p[0], p[1]), nx = kt[0] * n[0] + kn[0] * n[1], ny = kt[1] * n[0] + kn[1] * n[1]; B.v(w[0], o.g + p[2], -w[1], nx, n[2], -ny, ((flat === 2 ? p[1] : p[0]) + ou) / z, ((flat === 1 ? p[1] : p[2]) + ov) / z, lay, m[0], m[1], m[2]); } };
    const shade = (c, w) => { const v = w * 0.84; return [clamp(c[0] * v * 255, 0, 255), clamp(c[1] * v * 255, 0, 255), clamp(c[2] * v * 255, 0, 255)]; };
    for (let i = 0; i < list.length; i++) {
      const h = list[i], y1 = y0 + h, mid = y0 + h / 2, last = i === list.length - 1, near = det > 1 && y0 < (o.near || 0), hn = last ? 0 : list[i + 1];
      for (let k = 0; k < 4; k++) {
        const f = F[k], e = F[(k + 1) % 4]; kn = f.n; kt = f.t; const base = o.out(mid, 0, k), W = o.out(mid, 0, (k + 1) % 4) - 0.02, gap = o.gap && o.gap(k, y0, y1);
        let u = -W, prev = null, row = [];
        // lay the row out first, so that each block knows its neighbours
        while (u < W - 0.05) { let l = h * (o.len || 1.25) * (0.62 + 0.95 * R()) * merge + 0.12; if (W - u - l < h * 0.55) l = W - u; const c = u + l / 2, corner = Math.min(c + W, W - c) < h * 1.3; let d = o.out(mid, c, k) + (R() - 0.5) * 2 * rough + (R() < 0.10 ? (R() - 0.7) * rough * 3 : 0), gone = R() < (o.gone || 0) * (corner ? 5 : 1) && i > 0; if (gap && c + l / 2 > gap[0] && c - l / 2 < gap[1]) gone = 2; row.push([u, u + l, d, gone]); u += l; }
        for (let j = 0; j < row.length; j++) {
          const [a, c, d, gone] = row[j]; if (gone) continue; const m = (a + c) / 2, w = pt(m, d); B = raw(w[0], w[1]);
          const g = 0.008 + 0.012 * R(), u0 = a + g, u1 = c - g, t = o.tone(R, mid, m, k), nxt = last ? d - 1.4 : Math.min(d - 0.2, o.out(y1 + hn / 2, m, k) - rough * 2.2 - 0.12), J = () => (R() - 0.5) * rough * 0.7, ou = R() * 7, ov = R() * 7, dr = (R() - 0.5) * 0.05 * h, dl = (R() - 0.5) * 0.05 * h, ch = Math.min(0.11, h * 0.12) * (0.5 + R());
          const lo = shade(t, 0.80), hi = shade(t, 1.03), tp = shade(t, 1.06), tb = shade(t, 0.72), pc = near ? 0.03 + 0.06 * R() : 0;
          const p0 = [u0 + pc, d + J(), y0], p1 = [u1 - pc, d + J(), y0], p2 = [u1 - pc, d + J() - 0.02, y1 + dr - ch], p3 = [u0 + pc, d + J() - 0.02, y1 + dl - ch], t2 = [u1 - pc, p2[1] - ch, y1 + dr], t3 = [u0 + pc, p3[1] - ch, y1 + dl];
          face(p0, p1, p2, p3, [0, 1, 0], [0, 0.92, 0.39], lo, hi, ou, ov); face(p3, p2, t2, t3, [0, 0.8, 0.6], [0, 0.45, 0.89], hi, tp, ou, ov); face(t3, t2, [u1, nxt, y1 + dr], [u0, nxt, y1 + dl], [0, 0.25, 0.97], [0, 0, 1], tp, tb, ou, ov, 1);
          if (near) { const q = pc * 1.2 + 0.02; face([u0, d - q, y0], p0, p3, [u0, d - q, y1 + dl - ch], [-0.75, 0.66, 0], [-0.7, 0.6, 0.38], lo, hi, ou, ov); face(p1, [u1, d - q, y0], [u1, d - q, y1 + dr - ch], p2, [0.75, 0.66, 0], [0.7, 0.6, 0.38], lo, hi, ou, ov); }
          // the ends, where the next block stands further back or is gone
          const q = j ? row[j - 1] : null, r = j < row.length - 1 ? row[j + 1] : null, dl2 = !q ? d - 1.2 : q[3] ? Math.min(d - 1.3, nxt) : q[2], dr2 = !r ? d - 1.2 : r[3] ? Math.min(d - 1.3, nxt) : r[2];
          if (dl2 < d - 0.03) face([u0, dl2 - 0.1, y0], [u0, d - pc, y0], [u0, d - pc, y1 + dl - ch * 0.5], [u0, dl2 - 0.1, y1 + dl], [-1, 0, 0], [-1, 0, 0], lo, shade(t, 0.95), ou, ov, 2);
          if (dr2 < d - 0.03) face([u1, d - pc, y0], [u1, dr2 - 0.1, y0], [u1, dr2 - 0.1, y1 + dr], [u1, d - pc, y1 + dr - ch * 0.5], [1, 0, 0], [1, 0, 0], lo, shade(t, 0.95), ou, ov, 2);
        }
        // the core behind: dark, plain, a block's depth in
        const st = o.follow ? 4 : 40, ds = o.depth || 0.85; for (let a = -W; a < W - 0.01;) { let c = Math.min(W, a + st), s = a; if (gap) { if (a >= gap[0] - 0.01 && a < gap[1]) { a = gap[1]; continue; } if (a < gap[0] && c > gap[0]) c = gap[0]; } const m = (a + c) / 2, d = o.out(mid, m, k) - ds, w = pt(m, d), t = shade(o.tone(R, mid, m, k), dk); B = raw(w[0], w[1]); face([s, d, y0 - 0.1], [c, d, y0 - 0.1], [c, d, y1], [s, d, y1], [0, 1, 0], [0, 1, 0], t, t, 3, 5); a = c; }
      }
      y0 = y1;
    }
    // the top
    kn = N[2]; kt = [1, 0]; const tw = o.out(y0, 0, 1), td = o.out(y0, 0, 2); if (tw > 0.3) { B = raw(o.x, o.y); const c = shade(o.tone(R, y0, 0, 0), 0.9); face([-tw, td, y0 - 0.02], [tw, td, y0 - 0.02], [tw, -td, y0 - 0.02], [-tw, -td, y0 - 0.02], [0, 0, 1], [0, 0, 1], c, c, 0, 0, 1); }
    return y0;
  };

  // walls round its foot for people on foot, open where a stair or a door is
  GZ.foot = (T, x, y, a, b, g, open) => { const q = [[x - a, y + b], [x + a, y + b], [x + a, y - b], [x - a, y - b]]; q.forEach((p, i) => { const r = q[(i + 1) % 4]; if (i === 0 && open) { T.solidWalls.push([p[0], p[1], open[0], p[1]], [open[1], p[1], r[0], r[1]]); return; } T.solidWalls.push([p[0], p[1], r[0], r[1]]); }); };

  /* ---------- weathered colours ---------- */
  const warm = [0.98, 0.86, 0.735], grey = [0.80, 0.775, 0.745], mix = (p, q, f) => p.map((v, i) => v + (q[i] - v) * f);
  const khufu = (R, h, u, k) => { const n = noise(u * 0.05 + k * 9, h * 0.06) + noise(u * 0.21 + k * 5, h * 0.3) * 0.7, v = 0.76 + 0.30 * R() + n * 0.46 - (R() < 0.10 ? 0.2 : 0); return mix(warm, grey, clamp(0.35 + n * 0.8 + (R() - 0.5) * 0.7, 0, 1)).map(c => c * v); };
  const khafre = (R, h, u, k) => { const n = noise(u * 0.045 + k * 7, h * 0.05) + noise(u * 0.2 + k, h * 0.3) * 0.8, v = 0.74 + 0.30 * R() + n * 0.44 - (R() < 0.1 ? 0.16 : 0); return mix([0.97, 0.84, 0.71], [0.80, 0.76, 0.715], clamp(0.4 + n + (R() - 0.5) * 0.7, 0, 1)).map(c => c * v); };
  const mink = (R, h, u, k) => { const n = noise(u * 0.06 + k * 3, h * 0.08), v = 0.72 + 0.32 * R() + n * 0.4; return mix([0.96, 0.835, 0.705], [0.79, 0.75, 0.71], clamp(0.4 + n + (R() - 0.5) * 0.8, 0, 1)).map(c => c * v); };
  GZ.tones = { khufu, khafre, mink };

  // smooth casing: blocks whose outer faces lie in the plane of the finished side, wherever there(h, u, k) says they are still in place
  GZ.skin = (T, o) => {
    const R = K.RNG(o.seed), lay = S.layer[o.key], z = S.SIZES[o.key], det = T.detail, raws = {}; const raw = (x, y) => { const id = Math.floor((x + 2000) / 80) + '_' + Math.floor((y + 2000) / 80); return raws[id] || (raws[id] = (T.cells['skin:' + o.id + id] = { w: new EX.Walls(), raw: new EX.Raw(4096) }).raw); };
    const sl = o.slope, nl = Math.hypot(1, sl), nn = [0, 1 / nl, sl / nl], hh = o.h, J = o.jag || 0.04, th = o.thick; let B, kn, kt;
    const v = (p, n, m, ou, ov, fl) => { const x = o.x + kt[0] * p[0] + kn[0] * p[1], y = o.y + kt[1] * p[0] + kn[1] * p[1]; B.v(x, o.g + p[2], -y, kt[0] * n[0] + kn[0] * n[1], n[2], -(kt[1] * n[0] + kn[1] * n[1]), ((fl === 2 ? p[1] : p[0]) + ou) / z, ((fl === 1 ? p[1] : p[2] * 1.25) + ov) / z, lay, m[0], m[1], m[2]); };
    for (let k = 0; k < 4; k++) { kn = N[k]; kt = [-kn[1], kn[0]]; const outAt = h => (k % 2 ? o.a : o.b) - h * sl, wid = h => (k % 2 ? o.b : o.a) - h * sl; let y0 = o.from, i = 0;
      while (y0 < o.to - 0.05) { const h = Math.min(hh * (0.88 + 0.24 * ((i * 7919 + 13) % 17) / 17), o.to - y0), y1 = y0 + h, W = wid(y0); let u = -W;
        while (u < W - 0.05) { let l = h * (1.1 + 1.3 * R()) * (det > 0 ? 1 : 2.2); if (W - u - l < h) l = W - u; const m = u + l / 2, a = u, c = u + l; u = c; if (!o.there(y0 + h / 2, m, k)) continue;
          const t = o.tone(R, y0, m, k), j = () => (R() - 0.5) * J, w1 = wid(y1), cu = q => clamp(q, -w1, w1), d0 = outAt(y0), d1 = outAt(y1), e = (R() - 0.5) * J * 1.4, g = 0.006, p0 = [a + g, d0 + j() + e, y0 + g], p1 = [c - g, d0 + j() + e, y0 + g], p2 = [cu(c - g), d1 + j() + e, y1 - g], p3 = [cu(a + g), d1 + j() + e, y1 - g], w = [o.x + kt[0] * m + kn[0] * d0, o.y + kt[1] * m + kn[1] * d0]; B = raw(w[0], w[1]);
          const cl = s => t.map(q => clamp(q * s * 255, 0, 255)), c0 = cl(0.95), c1 = cl(1.02), ou = R() * 5, ov = R() * 5, dn = [0, 0, -1]; [[p0, c0], [p1, c0], [p2, c1], [p3, c1]].forEach(q => v(q[0], nn, q[1], ou, ov));
          const rn = m2 => !o.there(y0 + h / 2, m2, k), dark = cl(0.5), sd = cl(0.8); if (!o.there(y0 - h / 2, m, k)) [[p0[0], d0 - th, y0], [p1[0], d0 - th, y0], p1, p0].forEach(q => v(q, dn, dark, ou, ov, 1));
          if (rn(a - h * 0.8)) [[p0[0], d0 - th, y0], p0, p3, [p3[0], d1 - th, y1]].forEach(q => v(q, [-1, 0, 0], sd, ou, ov, 2)); if (rn(c + h * 0.8)) [p1, [p1[0], d0 - th, y0], [p2[0], d1 - th, y1], p2].forEach(q => v(q, [1, 0, 0], sd, ou, ov, 2)); if (!o.there(y1 + h / 2, m, k)) [p3, p2, [p2[0], d1 - th, y1], [p3[0], d1 - th, y1]].forEach(q => v(q, [0, 0.1, 0.99], c1, ou, ov, 1));
        } y0 = y1; i++; } }
  };

  /* ---------- the Great Pyramid ---------- */
  const KH = GZ.KH = { A: 230.33 / 2, SL: 0.7855, BACK: 1.75, TOP: 138.5 };
  // how far out the rough core stands: the finished side less the lost casing, a little hollow down the middle of each face, eaten back at the corners
  const khOut = (h, u, k) => { const w = KH.A - h * KH.SL; return w - KH.BACK - 0.75 * (1 - Math.min(1, Math.abs(u) / Math.max(1, w))) * Math.min(1, w / 40) + noise(u * 0.055 + k * 31, h * 0.09) * 0.75 + noise(u * 0.17 + k * 11, h * 0.23) * 0.4; };
  GZ.khOut = khOut;
  X.push(T => {
    KH.list = courses(KH.TOP, 203, 5, 1.62); const HOLE = GZ.HOLE;
    GZ.stack(T, { id: 'kh', seed: 11, x: 0, y: 0, a: KH.A, b: KH.A, g: 0, list: KH.list, out: khOut, tone: khufu, gone: 0.018, near: 17, rough: 0.12, gap: HOLE });
    GZ.foot(T, 0, 0, KH.A - 1.0, KH.A - 1.0, 0, GZ.OPEN);
    // casing stones still in place at the foot, in the middle of the north side, and the limestone pavement in front of them
    GZ.skin(T, { id: 'kh', seed: 3, x: 0, y: 0, a: KH.A, b: KH.A, g: 0, key: 'casing', slope: KH.SL, h: 1.49, thick: 2.2, from: 0, to: 1.49, jag: 0.02, tone: R => { const v = 0.92 + 0.12 * R(); return [1.08 * v, 1.0 * v, 0.88 * v]; }, there: (h, u, k) => k === 0 && h > 0 && h < 1.5 && u > -11 && u < 6.5 || k === 2 && h > 0 && h < 1.5 && u > 22 && u < 27 || k === 3 && h > 0 && h < 1.5 && u > -4 && u < 1 });
    // the mast on the top, as high as the point once was
    const b = T.cell(0, 0).b, st = KH.TOP; b.set('iron'); b.tint(1.6, 1.5, 1.4); b.push(); b.move(0, st, 0); b.prism(6, 0.06, 0.035, 0, 146.6 - st, 0, ''); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI, c = Math.cos(a) * 1.7, s = Math.sin(a) * 1.7; b.quad(c, 0, s, c + 0.09, 0, s, 0.05, 4.6, 0, -0.04, 4.6, 0); b.quad(c, 0, s + 0.09, c, 0, s, 0, 4.6, -0.04, 0, 4.6, 0.05); } b.pop();
  });

  /* ---------- Khafre's pyramid: the smooth cap, and the ragged stone under it ---------- */
  const KF = GZ.KF = { x: -335.1, y: -354.0, A: 215.25 / 2, SL: 0.7490, g: 10.1, TOP: 136.4 };
  const capAt = (u, k) => 99 + noise(u * 0.045 + k * 13, 3) * 15 + noise(u * 0.16 + k * 7, 9) * 7 + noise(u * 0.6 + k * 3, 5) * 4;
  X.push(T => {
    const out = (h, u, k) => { const w = KF.A - h * KF.SL; return w - 1.9 + noise(u * 0.05 + k * 17, h * 0.07) * 1.5 + noise(u * 0.19 + k * 5, h * 0.22) * 0.8 - (h > capAt(u, k) - 1 ? 0.3 : 0); };
    GZ.stack(T, { id: 'kf', seed: 21, x: KF.x, y: KF.y, a: KF.A, b: KF.A, g: KF.g, list: courses(KF.TOP - 0.6, 168, 9, 1.25), out, tone: khafre, gone: 0.045, near: 11, rough: 0.15, len: 1.15, depth: 0.95 });
    GZ.skin(T, { id: 'kf', seed: 5, x: KF.x, y: KF.y, a: KF.A, b: KF.A, g: KF.g, key: 'casing', slope: KF.SL, h: 0.92, thick: 2.0, from: 80, to: KF.TOP - 1.4, jag: 0.075, tone: (R, h, u, k) => { const n = noise(u * 0.1 + k * 4, h * 0.13) + noise(u * 0.4, h * 0.05) * 0.6, v = 0.80 + 0.15 * R() + n * 0.26; return mix([0.94, 0.84, 0.71], [0.83, 0.80, 0.76], clamp(0.5 + n + (R() - 0.5) * 0.5, 0, 1)).map(c => c * v); }, there: (h, u, k) => h > capAt(u, k) && h < KF.TOP - 1.2 - 2 * Math.abs(noise(u * 0.5 + k, 7)) });
    // the lowest course was granite; some of it still lies along the foot
    GZ.skin(T, { id: 'kg', seed: 6, x: KF.x, y: KF.y, a: KF.A, b: KF.A, g: KF.g, key: 'redgranite', slope: KF.SL, h: 1.05, thick: 1.6, from: 0, to: 1.05, jag: 0.12, tone: R => { const v = 0.8 + 0.3 * R(); return [v, 0.96 * v, 0.92 * v]; }, there: (h, u, k) => h > 0 && h < 1.06 && (k === 3 && u > -96 && u < -38 || k === 2 && u > 40 && u < 78 || k === 0 && u > -60 && u < -22) });
    GZ.foot(T, KF.x, KF.y, KF.A - 0.6, KF.A - 0.6, KF.g);
  });

  /* ---------- Menkaure's, with granite round its foot and the gash in its north face ---------- */
  const MK = GZ.MK = { x: -573.8, y: -741.4, a: 51.1, b: 52.3, SL: 0.80, g: 13.2, TOP: 61.5 };
  const GASH = (h, u, k) => k !== 0 ? 0 : 6.2 * K.sstep(9, 15, h) * (1 - K.sstep(36, 47, h)) * (1 - K.sstep(3.6 + noise(h * 0.4, 2) * 2.4, 6.2 + noise(h * 0.4, 8) * 2.4, Math.abs(u - 1.5)));
  X.push(T => {
    const gran = (h, u, k) => { const e = k === 0 ? 14.5 - 7 * K.sstep(5, 24, Math.abs(u + 2)) + noise(u * 0.13, 4) * 7 : k === 1 ? 7 + noise(u * 0.1, 6) * 13 : k === 3 ? 10.5 + noise(u * 0.09, 12) * 11 : 5.2 + noise(u * 0.11, 9) * 12; return h > 0 && h < e && !(k === 0 && h > 8.6 && Math.abs(u - 1.5) < 5); };
    const out = (h, u, k) => (k % 2 ? MK.a : MK.b) - h * MK.SL - 1.5 + noise(u * 0.07 + k * 23, h * 0.1) * 1.2 + noise(u * 0.23 + k * 5, h * 0.27) * 0.7 - GASH(h, u, k);
    GZ.stack(T, { id: 'mk', seed: 31, x: MK.x, y: MK.y, a: MK.a, b: MK.b, g: MK.g, list: courses(MK.TOP, 56, 12, 1.5), out, tone: mink, gone: 0.03, near: 24, rough: 0.12, len: 1.45, follow: true, depth: 1.0 });
    GZ.skin(T, { id: 'mk', seed: 8, x: MK.x, y: MK.y, a: MK.a, b: MK.b, g: MK.g, key: 'redgranite', slope: MK.SL, h: 1.03, thick: 1.5, from: 0, to: 17, jag: 0.14, tone: (R, h, u, k) => { const v = (k === 0 && Math.abs(u) < 9 ? 1.0 : 0.80) + 0.22 * R() + noise(u * 0.2, h * 0.3) * 0.2; return [0.98 * v, 0.84 * v, 0.67 * v]; }, there: gran });
    GZ.foot(T, MK.x, MK.y, MK.a + 0.2, MK.b + 0.2, MK.g);
  });

  /* ---------- the small ones, for queens ---------- */
  X.push(T => {
    const small = (id, x, y, side, g, top, seed, o) => { o = o || {}; const A = side / 2, sl = o.slope || 0.786, prof = o.steps ? h => { const s = top / o.steps, i = Math.min(o.steps - 1, Math.floor(h / s)); return A - 0.6 - i * (A * 0.72 / o.steps) - (h - i * s) * 0.14; } : h => A - 1.2 - h * sl;
      const list = []; { const R = K.RNG(seed); let t = 0; while (t < top) { const h = (o.big || 0.62) * (0.8 + 0.4 * R()); list.push(h); t += h; } }
      GZ.stack(T, { id, seed, x, y, a: A, b: A, g, list, out: (h, u, k) => prof(Math.min(h, top)) + noise(u * 0.11 + k * 9 + seed, h * 0.15) * (o.ruin || 1.6) + noise(u * 0.3 + k * 3, h * 0.4) * 0.8 - Math.max(0, h - top * 0.72) * (o.crumble || 0.4), tone: khafre, gone: 0.05, near: 8, rough: 0.12, len: 1.3, follow: true, depth: 0.8 }); GZ.foot(T, x, y, A - 0.2, A - 0.2, g); };
    small('g1a', 193.4, -33.7, 49.5, -1.0, 17.5, 41); small('g1b', 193.4, -92.3, 49.0, -1.2, 15.5, 42, { ruin: 2.2 }); small('g1c', 192.4, -143.8, 46.2, -1.6, 21.5, 43, { ruin: 1.2, crumble: 0.2 });
    small('g3a', -570, -840.5, 44.0, 11.6, 24.5, 44, { ruin: 1.0, big: 0.9, crumble: 0.1 }); small('g3b', -617.5, -839.5, 31.2, 12.2, 17.5, 45, { steps: 4, big: 1.05, ruin: 0.8, crumble: 0.2 }); small('g3c', -663, -841, 31.6, 12.8, 16.5, 46, { steps: 4, big: 1.05, ruin: 0.9, crumble: 0.3 });
    small('g2a', -333, -500.5, 20.9, 9.2, 2.6, 47, { big: 0.7, crumble: 0.1, ruin: 1.4 });
    GZ.skin(T, { id: 'g1c', seed: 71, x: 192.4, y: -143.8, a: 23.1, b: 23.1, g: -1.6, key: 'casing', slope: 0.786, h: 0.8, thick: 1.3, from: 0, to: 4, jag: 0.05, tone: R => { const v = 0.9 + 0.14 * R(); return [1.05 * v, 0.97 * v, 0.85 * v]; }, there: (h, u, k) => h > 0 && h < (k === 2 ? 3.2 : k === 1 ? 1.7 : 0) + noise(u * 0.3, 2) * 2.4 });
    GZ.skin(T, { id: 'g3a', seed: 72, x: -570, y: -840.5, a: 22, b: 22, g: 11.6, key: 'redgranite', slope: 0.786, h: 1.0, thick: 1.3, from: 0, to: 5, jag: 0.1, tone: R => { const v = 0.8 + 0.25 * R(); return [v, 0.95 * v, 0.9 * v]; }, there: (h, u, k) => h > 0 && h < (k === 1 ? 2.6 : 3.4) + noise(u * 0.25 + k, 2) * 4 });
  });
})(typeof self !== 'undefined' ? self : this);
