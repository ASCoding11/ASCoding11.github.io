/*
 * Curb Club's people: one plain body, sculpted as a single smooth surface, so nothing overlaps and no limb changes
 * thickness where two parts meet. A body is a set of rounded shapes melted together (a distance field), meshed once for
 * each build and kept. CC_BODY.dress(rig, build, detail) puts it on a modelkit rig in place of the rig's own mesh; the
 * bones, poses and reach are untouched. Units: the person is 1 tall, feet on y = 0, facing +z, their left is +x.
 */
(function () {
const T = THREE, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const ARM = 1.0, LEG = 0.2; // sculpted with the arms and legs apart (radians out from hanging), so they never melt together
const min2 = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// a bar with a round end of its own size at each end, s: how deep (front to back) it is next to its width
function bar(x, y, z, A, B, s) {
  s = s || 1; const px = x - A[0], py = y - A[1], pz = (z - A[2]) / s, bx = B[0] - A[0], by = B[1] - A[1], bz = (B[2] - A[2]) / s, l = bx * bx + by * by + bz * bz, t = l ? clamp((px * bx + py * by + pz * bz) / l, 0, 1) : 0, u = px - bx * t, v = py - by * t, w = pz - bz * t;
  return (Math.sqrt(u * u + v * v + w * w) - (A[3] + (B[3] - A[3]) * t)) * Math.min(1, s);
}
// A limb or the trunk: a line with a thickness that runs smoothly through the sizes given, like a turned table leg.
// rows: [along, half width, front, back, how far the middle sits sideways, and forward], from the top down.
function lathe(rows) {
  const n = rows.length, R = rows.map((r) => [r[0], r[1], r[2] == null ? r[1] : r[2], r[3] == null ? (r[2] == null ? r[1] : r[2]) : r[3], r[4] || 0, r[5] || 0]), M = R.map((r, i) => r.map((_, c) => { if (!c) return 0; const A = R[Math.max(0, i - 1)], B = R[Math.min(n - 1, i + 1)]; const d1 = i ? (r[c] - A[c]) / (r[0] - A[0]) : 0, d2 = i < n - 1 ? (B[c] - r[c]) / (B[0] - r[0]) : 0; return !i ? d2 : i === n - 1 ? d1 : d1 * d2 <= 0 ? 0 : 2 * d1 * d2 / (d1 + d2); })), q = [0, 0, 0, 0, 0, 0];
  return (u, v, z) => {
    const y = clamp(v, R[n - 1][0], R[0][0]); let i = 0; while (i < n - 2 && y < R[i + 1][0]) i++; const A = R[i], B = R[i + 1], h = B[0] - A[0], t = (y - A[0]) / h, t2 = t * t, t3 = t2 * t;
    for (let c = 1; c < 6; c++) q[c] = (2 * t3 - 3 * t2 + 1) * A[c] + (t3 - 2 * t2 + t) * h * M[i][c] + (3 * t2 - 2 * t3) * B[c] + (t3 - t2) * h * M[i + 1][c];
    const x = u - q[4], w = z - q[5], a = q[1], b = w > 0 ? q[2] : q[3], k0 = Math.hypot(x / a, w / b), k1 = Math.hypot(x / (a * a), w / (b * b)), d = k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -Math.min(a, b), e = Math.abs(v - y), r = Math.min(a, b);
    return e > 0 ? Math.sqrt(Math.max(0, d + r) ** 2 + e * e) - r : d; };
}
function sculpt(b, J) {
  const cA = Math.cos(ARM), sA = Math.sin(ARM), cL = Math.cos(LEG), sL = Math.sin(LEG), X = J.shX, Y = J.sh, h = J.hipX, a = b.arm, g = b.leg, c = b.chest, w = b.waist, p = b.hip, n = b.neck, f = b.foot, q = b.head;
  const armAt = (x, y) => { const u = Math.abs(x) - X, v = y - Y; return [u * cA + v * sA + 0, -u * sA + v * cA]; }; // out from the bone, along it (down is minus)
  const legAt = (x, y, sd) => { const u = x * sd - h, v = y - J.hip; return [u * cL + v * sL, -u * sL + v * cL]; };
  const el = J.elbow - Y, wr = J.wrist - Y, kn = J.knee - J.hip, an = J.ankle - J.hip, so = -J.hip;
  const wc = (w + c) / 2, wp = (w + p) / 2, trunk = lathe([[0.866, 0.029 * n, 0.020 * n, 0.037 * n], [0.846, 0.034 * n, 0.026 * n, 0.040 * n], [0.828, 0.052, 0.037, 0.045], [0.804, 0.078 * c, 0.050 * c, 0.053 * c], [0.765, 0.0950 * c, 0.063 * c, 0.059 * c], [0.725, 0.0935 * c, 0.066 * c, 0.057 * c], [0.680, 0.0880 * wc, 0.060 * wc, 0.052 * wc], [0.632, 0.0825 * w, 0.056 * w, 0.049 * w], [0.602, 0.0830 * w, 0.056 * w, 0.050 * w], [0.566, 0.0870 * wp, 0.057 * wp, 0.056 * wp], [0.532, 0.0890 * p, 0.057 * p, 0.061 * p], [0.500, 0.0820 * p, 0.054 * p, 0.060 * p], [0.470, 0.0600 * p, 0.047 * p, 0.052 * p]]);
  const torso = (x, y, z) => min2(trunk(x, y, z), bar(Math.abs(x), y, z, [0.020, 0.832, -0.012, 0.020], [X * 0.9, Y + 0.012, -0.004, 0.022 * a], 1), 0.024);
  const armL = lathe([[0.016, 0.0270 * a, 0.0290 * a], [-0.008, 0.0325 * a, 0.0345 * a], [-0.040, 0.0310 * a, 0.0335 * a], [-0.085, 0.0268 * a, 0.0300 * a], [el + 0.018, 0.0225 * a, 0.0240 * a], [el - 0.006, 0.0222 * a, 0.0228 * a, 0.0236 * a], [el - 0.038, 0.0240 * a, 0.0246 * a], [el - 0.085, 0.0198 * a, 0.0206 * a], [wr + 0.022, 0.0150 * a, 0.0166 * a], [wr, 0.0136 * a, 0.0160 * a]]), arm = (x, y, z) => { const q = armAt(x, y); return armL(q[0], q[1], z); };
  const hk = b.hand, hand = (x, y, z) => { const [u, v0] = armAt(x, y), v = v0 - wr; // palm to the body, thumb forward, fingers a little curled
    let d = bar(z, v, u, [-0.010 * hk, -0.030 * hk, 0, 0.0112 * hk], [0.010 * hk, -0.030 * hk, 0, 0.0112 * hk], 0.95); d = min2(d, bar(u, v, z, [0, 0, 0, 0.0128 * a], [0, -0.022 * hk, 0.001, 0.0125 * hk], 1), 0.012);
    for (let k = 0; k < 4; k++) { const fz = (0.0165 - k * 0.0108) * hk, L = [0.038, 0.043, 0.040, 0.031][k] * hk, r = [0.0063, 0.0065, 0.0062, 0.0055][k] * hk, y0 = -0.040 * hk; d = min2(d, min2(bar(u, v, z, [0, y0, fz, r * 1.06], [-0.003 * hk, y0 - L * 0.52, fz, r], 1), bar(u, v, z, [-0.003 * hk, y0 - L * 0.52, fz, r], [-0.013 * hk, y0 - L, fz * 0.97, r * 0.86], 1), 0.003), 0.004); }
    return min2(d, min2(bar(u, v, z, [-0.002, -0.014 * hk, 0.012 * hk, 0.0090 * hk], [-0.005 * hk, -0.030 * hk, 0.027 * hk, 0.0076 * hk], 1), bar(u, v, z, [-0.005 * hk, -0.030 * hk, 0.027 * hk, 0.0074 * hk], [-0.008 * hk, -0.050 * hk, 0.032 * hk, 0.0060 * hk], 1), 0.004), 0.010); };
  const legL = lathe([[0.024, 0.0455 * g, 0.0470 * g, 0.0520 * g], [-0.030, 0.0480 * g, 0.0500 * g, 0.0530 * g, 0.002], [-0.095, 0.0445 * g, 0.0485 * g, 0.0455 * g, 0.002], [-0.165, 0.0375 * g, 0.0425 * g, 0.0375 * g], [kn + 0.020, 0.0315 * g, 0.0355 * g, 0.0310 * g], [kn - 0.018, 0.0288 * g, 0.0315 * g, 0.0300 * g], [kn - 0.070, 0.0312 * g, 0.0270 * g, 0.0385 * g], [kn - 0.120, 0.0265 * g, 0.0238 * g, 0.0320 * g], [an + 0.055, 0.0200 * g, 0.0205 * g, 0.0230 * g], [an + 0.012, 0.0190 * g, 0.0210 * g, 0.0220 * g], [an - 0.012, 0.0200 * g, 0.0220 * g, 0.0230 * g]]), leg = (x, y, z, sd) => { const [u, v] = legAt(x, y, sd), d = legL(u, v, z);
    // the foot, with a flat sole
    const s0 = v - so; let e = bar(u, s0, z, [0, 0.022, -0.018 * f, 0.0225 * f], [0.001 * f, 0.021, 0.022 * f, 0.0225 * f], 1.1);
    e = min2(e, bar(u, s0, z, [0, 0.036, 0.004 * f, 0.0185 * f], [0.001, 0.018, 0.066 * f, 0.0170 * f], 1), 0.014); e = min2(e, bar(u, s0, z, [-0.006 * f, 0.012, 0.070 * f, 0.0175 * f], [0.007 * f, 0.012, 0.070 * f, 0.0175 * f], 1.1), 0.016); e = min2(e, bar(u, s0, z, [-0.004 * f, 0.010, 0.092 * f, 0.0150 * f], [0.004 * f, 0.010, 0.090 * f, 0.0145 * f], 1), 0.012);
    e = -min2(-e, s0, 0.006); // cut at the ground, with a soft edge
    return min2(d, e, 0.022); };
  const neck = (x, y, z) => bar(x, y, z, [0, 0.840, -0.010, 0.0295 * n], [0, 0.905, -0.008, 0.0265 * n], 1);
  const hy = J.head, head = (x, y, z) => { const m = Math.abs(x) / q, v = (y - hy) / q, t = z / q;
    let d = bar(m, v, t, [0, 0.019, -0.010, 0.0430], [0, 0.017, 0.005, 0.0415], 1.06);
    d = min2(d, bar(m, v, t, [0.007, -0.006, 0.0140, 0.0335], [0.005, -0.0375, 0.0260, 0.0205], 1), 0.030); // face and jaw, left plain
    d = min2(d, bar(m, v, t, [0.0425, 0.006, -0.004, 0.0062], [0.0400, -0.010, 0.000, 0.0042], 1.6), 0.010); // ears
    return d * q; };
  // parts too far away to matter are skipped, which makes building a body several times quicker
  const legs = (x, y, z) => y > 0.64 ? 1 : Math.abs(x) > 0.05 ? leg(x, y, z, x > 0 ? 1 : -1) : min2(leg(x, y, z, 1), leg(x, y, z, -1), 0.030), core = (x, y, z) => { const t = y < 0.38 || Math.abs(x) > 0.24 ? 1 : torso(x, y, z); return y < 0.78 || Math.abs(x) > 0.16 ? t : min2(t, min2(neck(x, y, z), head(x, y, z), 0.016), 0.014); };
  const all = (x, y, z) => { let d = min2(core(x, y, z), legs(x, y, z), 0.030); if (Math.abs(x) < 0.02) return d; d = min2(d, arm(x, y, z), 0.026); return armAt(x, y)[1] - wr > 0.07 ? d : min2(d, hand(x, y, z), 0.008); };
  // which bones move a point
  const bones = (x, y, z) => {
    const sd = x > 0 ? 1 : -1, L = sd > 0, t0 = torso(x, y, z), W = {}, put = (k, v) => { if (v > 0.002) W[k] = (W[k] || 0) + v; };
    const [, av] = armAt(x, y), aw = Math.abs(x) > 0.05 ? smooth(-0.020, 0.030, Math.min(t0, core(x, y, z)) - Math.min(arm(x, y, z), hand(x, y, z))) * smooth(0.034, -0.012, av) : 0;
    if (aw > 0) { const e = smooth(el + 0.026, el - 0.026, av), q2 = smooth(wr + 0.014, wr - 0.010, av); put(L ? 'shL' : 'shR', aw * (1 - e)); put(L ? 'elL' : 'elR', aw * e * (1 - q2)); put(L ? 'haL' : 'haR', aw * e * q2); }
    const r = 1 - aw, [, lv] = legAt(x, y, sd), lw = y < 0.60 ? smooth(0.030, -0.062, lv) * smooth(-0.012, 0.030, x * sd + Math.max(0, -lv - 0.06)) : 0;
    if (lw > 0) { const e = smooth(kn + 0.030, kn - 0.030, lv), q2 = smooth(an + 0.036, an - 0.010, lv); put(L ? 'thL' : 'thR', r * lw * (1 - e)); put(L ? 'knL' : 'knR', r * lw * e * (1 - q2)); put(L ? 'ftL' : 'ftR', r * lw * e * q2); }
    const o = r * (1 - lw), s1 = smooth(J.hip + 0.025, J.waist + 0.035, y), s2 = smooth(J.waist + 0.020, J.chest + 0.035, y), s3 = smooth(0.835, 0.872, y), s4 = smooth(0.868, 0.900, y); put('hips', o * (1 - s1)); put('spine', o * s1 * (1 - s2)); put('chest', o * s2 * (1 - s3)); put('neck', o * s3 * (1 - s4)); put('head', o * s4); return W; };
  return { all, bones, armAt, wr, sA, cA, X, Y };
}
// Surface nets: one point in every little cube the skin passes through, joined to its neighbours. Empty blocks are skipped.
function mesh(fn, lo, hi, s, cuts) {
  const N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / s) + 1), nx = N[0], ny = N[1], nz = N[2], V = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), Bk = 4, rad = s * Bk * 0.95;
  for (let k = 0; k < nz; k += Bk) for (let j = 0; j < ny; j += Bk) for (let i = 0; i < nx; i += Bk) {
    const d = fn(lo[0] + (i + 1.5) * s, lo[1] + (j + 1.5) * s, lo[2] + (k + 1.5) * s), far = Math.abs(d) > rad + s;
    for (let c = k; c < Math.min(k + Bk, nz); c++) for (let e = j; e < Math.min(j + Bk, ny); e++) for (let a = i; a < Math.min(i + Bk, nx); a++) V[id(a, e, c)] = far ? d : fn(lo[0] + a * s, lo[1] + e * s, lo[2] + c * s);
  }
  const at = new Int32Array(V.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const v = [0, 0, 0]; const g = (a, b, c) => V[id(i + a, j + b, k + c)]; let neg = 0; for (let q = 0; q < 8; q++) if (g(q & 1, q >> 1 & 1, q >> 2) < 0) neg++; if (!neg || neg === 8) continue;
    for (let ax = 0; ax < 3; ax++) for (let q = 0; q < 4; q++) { const A = [0, 0, 0]; A[(ax + 1) % 3] = q & 1; A[(ax + 2) % 3] = q >> 1; const B = A.slice(); B[ax] = 1; const a = g(...A), b = g(...B); if (a < 0 === b < 0) continue; const t = a / (a - b); for (let e = 0; e < 3; e++) v[e] += A[e] + (B[e] - A[e]) * t; m++; }
    at[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + v[0] / m) * s, lo[1] + (j + v[1] / m) * s, lo[2] + (k + v[2] / m) * s);
  }
  const st = [1, nx, nx * ny]; for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = id(i, j, k), a = V[o] < 0; for (let ax = 0; ax < 3; ax++) { if (a === V[o + st[ax]] < 0) continue; const u = st[(ax + 1) % 3], w = st[(ax + 2) % 3], p = at[o - u - w], q = at[o - w], r = at[o], t = at[o - u]; if (p < 0 || q < 0 || r < 0 || t < 0) continue; if (a) idx.push(p, q, r, p, r, t); else idx.push(p, r, q, p, t, r); } }
  // cut along planes [side(x, y, z), its direction]: faces past one go, and the edge left is pulled exactly onto the plane
  // and the skin, so the finer head and hands meet the body with no gap and no lip
  let out = idx; for (const [sd] of cuts || []) { const nx = []; for (let i = 0; i < out.length; i += 3) { let n = 0; for (let e = 0; e < 3; e++) { const p = out[i + e] * 3; if (sd(pos[p], pos[p + 1], pos[p + 2]) < 0) n++; } if (n) nx.push(out[i], out[i + 1], out[i + 2]); } out = nx; }
  for (const [sd, dir] of cuts || []) for (const i of new Set(out)) { const p = i * 3; let c = sd(pos[p], pos[p + 1], pos[p + 2]); if (c < 0 || c > s * 3) continue; const D = dir(pos[p]), e = 0.0008; for (let r = 0; r < 5; r++) { c = sd(pos[p], pos[p + 1], pos[p + 2]); for (let q = 0; q < 3; q++) pos[p + q] -= D[q] * c; const x = pos[p], y = pos[p + 1], z = pos[p + 2], f = fn(x, y, z), g = [(fn(x + e, y, z) - f) / e, (fn(x, y + e, z) - f) / e, (fn(x, y, z + e) - f) / e], k = g[0] * D[0] + g[1] * D[1] + g[2] * D[2]; for (let q = 0; q < 3; q++) g[q] -= D[q] * k; const l = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 || 1; for (let q = 0; q < 3; q++) pos[p + q] -= g[q] * f / l; } }
  return { pos, idx: out };
}
const made = {};
function build(b, J, det) {
  const key = JSON.stringify([b, J.shX, J.hipX, det]); if (made[key]) return made[key];
  const S = sculpt(b, J), m = [1.5, 1.15, 1][det], P = [], I = [], add = (g) => { const o = P.length / 3; for (const v of g.pos) P.push(v); for (const i of g.idx) I.push(i + o); };
  const cut = (x, y) => S.armAt(x, y)[1] - S.wr, reach = S.X + S.sA * (S.Y - J.wrist) + 0.05, top = 0.862, out = (x, k) => [-(x > 0 ? 1 : -1) * S.sA * k, S.cA * k, 0];
  add(mesh(S.all, [-reach, -0.02, -0.10], [reach, 0.90, 0.15], 0.0118 * m, [[(x, y) => y - top, () => [0, 1, 0]], [(x, y) => Math.abs(x) < 0.2 ? -1 : -cut(x, y), (x) => out(x, -1)]]));
  add(mesh(S.all, [-0.08, 0.835, -0.09], [0.08, 1.03, 0.10], 0.0068 * m, [[(x, y) => top - y, () => [0, -1, 0]]]));
  for (const sd of [1, -1]) { const cx = sd * (S.X + S.sA * (S.Y - J.wrist + 0.045 * b.hand)), cy = S.Y - S.cA * (S.Y - J.wrist + 0.045 * b.hand), r = 0.075 * b.hand; add(mesh(S.all, [cx - r, cy - r, -0.045], [cx + r, cy + r, 0.055], 0.0046 * m, [[(x, y) => cut(x, y), (x) => out(x, 1)]])); }
  // drop points no face uses, then work out smooth normals, bone weights and a little shade in the creases
  const use = new Int32Array(P.length / 3).fill(-1), pos = []; let n = 0; for (let i = 0; i < I.length; i++) { const o = I[i]; if (use[o] < 0) { use[o] = n++; pos.push(P[o * 3], P[o * 3 + 1], P[o * 3 + 2]); } I[i] = use[o]; }
  const nor = new Float32Array(n * 3), col = new Float32Array(n * 3), srf = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), e = 0.0015, BN = MK.bones, F = S.all;
  // soften the bone weights across the surface, most round the hips, so nothing folds when the legs spread or bend
  const nb = Array.from({ length: n }, () => []), K = BN.length; for (let i = 0; i < I.length; i += 3) for (let q = 0; q < 3; q++) nb[I[i + q]].push(I[i + (q + 1) % 3]);
  let W = new Float32Array(n * K); for (let i = 0; i < n; i++) for (const [k, v] of Object.entries(S.bones(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]))) W[i * K + BN.indexOf(k)] = v;
  for (let r = 0; r < 14; r++) { const Q = W.slice(); for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1]; if (Math.abs(pos[i * 3]) > 0.2 || r > 3 && (y < 0.40 || y > 0.62) || !nb[i].length) continue; for (let k = 0; k < K; k++) { let v = 0; for (const j of nb[i]) v += W[j * K + k]; Q[i * K + k] = 0.4 * W[i * K + k] + 0.6 * v / nb[i].length; } } W = Q; }
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let a = F(x + e, y, z) - F(x - e, y, z), c = F(x, y + e, z) - F(x, y - e, z), d = F(x, y, z + e) - F(x, y, z - e); const l = Math.hypot(a, c, d) || 1; a /= l; c /= l; d /= l; nor[i * 3] = a; nor[i * 3 + 1] = c; nor[i * 3 + 2] = d;
    const ao = 0.80 + 0.20 * clamp(F(x + a * 0.04, y + c * 0.04, z + d * 0.04) / 0.036, 0, 1); col[i * 3] = ao; col[i * 3 + 1] = ao * 0.995; col[i * 3 + 2] = ao * 0.985; srf[i * 3] = 0.8; srf[i * 3 + 2] = 0.42; // the last is how much they glow, so the shaded side still reads as white at sunset
   
    const w = Array.from(W.subarray(i * K, i * K + K), (v, k) => [k, v]).sort((p, q) => q[1] - p[1]).slice(0, 4), sum = w.reduce((p, q) => p + q[1], 0) || 1; w.forEach(([k, v], j) => { si[i * 4 + j] = k; sw[i * 4 + j] = v / sum; });
  }
  const g = new T.BufferGeometry(), A = (nm, arr, s) => g.setAttribute(nm, new T.BufferAttribute(arr, s)); A('position', new Float32Array(pos), 3); A('normal', nor, 3); A('color', col, 3); A('surf', srf, 3); A('skinIndex', si, 4); A('skinWeight', sw, 4); g.setIndex(I); return (made[key] = g);
}
function dress(rig, b, det) {
  b = Object.assign({ shoulder: 1, chest: 1, waist: 1, hip: 1, arm: 1, leg: 1, neck: 1, head: 1, hand: 1, foot: 1 }, b); const B = rig.B, H = rig.H, m = rig.mesh, old = m.geometry, g = build(b, rig.J, det).clone(); g.scale(H, H, H); g.boundingSphere = old.boundingSphere;
  B.shL.rotation.z = ARM; B.shR.rotation.z = -ARM; B.thL.rotation.z = LEG; B.thR.rotation.z = -LEG; rig.g.updateMatrixWorld(true); // the pose it was sculpted in
  m.geometry = g; m.skeleton.calculateInverses(); for (const k of ['shL', 'shR', 'thL', 'thR']) B[k].rotation.z = 0; rig.g.updateMatrixWorld(true); const off = rig.dispose; rig.dispose = () => { g.dispose(); off(); };
}
window.CC_BODY = { dress, build };
})();
