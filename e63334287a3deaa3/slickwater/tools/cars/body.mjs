/*
 * One car's body from its design (fleet.mjs): the curves become a solid, the solid a skin of triangles, and everything drawn on it
 * (windows, lamps, grille, bumpers, panel gaps) is cut exactly along its outline, then sunk in, raised or given its own material.
 *
 *   const b = new Body(spec); b.region({...}); b.seam(...); b.make(); then b.tris holds the left half
 *   views: side(o) an Outline in (z, y) on the flank · front(o), rear(o) in (u, y): u is metres round the nose or tail from its middle, so
 *   a lamp can wrap round the corner · top(o) in (z, x) from above, on the bonnet, roof or boot
 */
import { curve, skin, height, smax, smin, solid, cut, grad, onto, clamp, lerp, unit, add, sub, cross, dot, len, sstep, Outline } from './kit.mjs';
export class Body {
  get Outline() { return Outline; }
  constructor(sp) {
    const S = this; S.sp = sp; S.regions = []; S.seams = []; S.zf = sp.wb / 2; S.zr = -sp.wb / 2; if (sp.axles) { S.zf = Math.max(...sp.axles); S.zr = Math.min(...sp.axles); } const zK = sp.back == null ? -sp.wb / 2 - sp.tail : sp.back, zM = sp.back == null ? 0 : (zK + sp.wb / 2 + sp.nose) / 2; if (sp.back != null) S.zr = zK + 0.5; const zA = zK - 0.3, zB = sp.wb / 2 + sp.nose + 0.3;
    const T = sp.tub, C = sp.cabin, x1 = sp.W / 2 + 0.15, k = Object.assign({ st: 0.07, f: 0.05, r: 0.05, b: 0.05, cab: 0.03, arch: 0.012, roof: 0.1, ws: 0.08, bl: 0.08 }, sp.k);
    const side = skin(T.side, zA, zB, -0.1, 1.6, 0.05), front = skin(T.front, -0.1, x1, -0.1, 1.6, 0.04), rear = skin(T.rear, -0.1, x1, -0.1, 1.6, 0.04), top = skin(T.top, zA, zB, -0.1, x1, 0.08), bot = curve(T.bottom, 0.1);
    const half = curve(T.plan, T.planSoft || 0.25), hz = sp.H + 0.3; S.half = half;
    let cs, cf, cr, ct; if (C) { cs = skin(C.side, zA, zB, 0.4, hz, 0.05); cf = skin(C.front, -0.1, x1, 0.4, hz, 0.05); cr = skin(C.rear, -0.1, x1, 0.4, hz, 0.05); ct = skin(C.top, zA, zB, -0.1, x1, 0.1); }
    const ar = sp.arch, fl = sp.flare == null ? 0.012 : sp.flare, fw = sp.flareW || 0.05, axles = sp.arches || sp.axles || [S.zf, S.zr], R = sp.R, xi = sp.W / 2 - sp.wide - 0.13;
    S.archD = (y, z) => { let d = 9; for (const a of axles) d = Math.min(d, Math.hypot(z - a, y - (sp.archY || R)) - ar); return d; };
    S.wall = (y, z) => { let x = half(z) - side(z, y); if (fl) { const d = S.archD(y, z); if (d < 0.3) x += fl * Math.exp(-Math.pow(Math.max(0, d) / fw, 2)); } return x; };
    const wall = (z, y) => S.wall(y, z), tubF = (x, y, z) => {
      x = Math.abs(x); const dz = z > zM; let f = smax(height(wall, z, y, x), height(top, z, x, y), k.st); if (dz) f = smax(f, height(front, x, y, z), k.f); else f = smax(f, height(rear, x, y, -z), k.r); return smax(f, bot(z) - y, k.b);
    }, cabF = (x, y, z) => { x = Math.abs(x); let g = smax(height(cs, z, y, x), height(ct, z, x, y), k.roof); if (z > (C.midZ == null ? zM : C.midZ)) g = smax(g, height(cf, x, y, z), k.ws); else g = smax(g, height(cr, x, y, -z), k.bl); return smax(g, (C.y0 || 0.90) - y, 0.03); };
    const F0 = S.F = (x, y, z) => { let f = tubF(x, y, z); if (C) f = smin(f, cabF(x, y, z), k.cab); if (sp.extra) f = sp.extra(f, x, y, z); return f; };
    S.isCab = p => C && cabF(p[0], p[1], p[2]) < tubF(p[0], p[1], p[2]) + 0.004; S.bot = bot; S.ar = ar; S.axles = axles; S.archY = sp.archY || R;   // the wheel arches are cut out in make()
    S.xi = xi; S.pull = p => onto(S.F, p, 3); S.box = [-0.05, -0.02, zK - 0.06, sp.W / 2 + 0.06, sp.H + 0.06, sp.wb / 2 + sp.nose + 0.06];
    // u: metres round the nose (or tail) from its middle, at the height yRef
    const wrap = (sg, y, z0) => { const A = [0], n = 260, P = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 0.62, dx = Math.sin(a), dz = Math.cos(a) * sg; let lo = 0.1, hi = 2.6; for (let q = 0; q < 26; q++) { const m = (lo + hi) / 2; if (F0(dx * m, y, z0 + dz * m) < 0) lo = m; else hi = m; } P.push([dx * lo, dz * lo]); if (i) A.push(A[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
      const f = (x, z) => { const u = clamp(Math.atan2(Math.abs(x), (z - z0) * sg) / (Math.PI * 0.62) * n, 0, n - 1e-6), i = Math.floor(u); return lerp(A[i], A[i + 1], u - i); }; f.at = (u, yy) => { let i = 0; while (i < n - 1 && A[i + 1] < u) i++; const t = (u - A[i]) / (A[i + 1] - A[i] || 1), a = (i + t) / n * Math.PI * 0.62, dx = Math.sin(a), dz = Math.cos(a) * sg; let lo = 0.1, hi = 2.6; for (let q = 0; q < 26; q++) { const m = (lo + hi) / 2; if (F0(dx * m, yy, z0 + dz * m) < 0) lo = m; else hi = m; } const p = [dx * lo, yy, z0 + dz * lo]; return { p, n: unit(grad(S.F, p)) }; }; return f; };
    const pv = 0.55; const zq = sp.back == null ? -sp.wb / 2 + pv - (sp.tail - 0.9) * 0.6 : zK + 0.75; S.uf = wrap(1, sp.yf || 0.55, sp.wb / 2 - pv + (sp.nose - 0.9) * 0.6); S.ur = wrap(-1, sp.yr || 0.6, zq); S.zfu = sp.wb / 2 - pv + (sp.nose - 0.9) * 0.6; S.zru = zq;
  }
  n(p) { return unit(grad(this.F, p)); }
  side(o) { return { d: p => o.d(p[2], p[1]), near: p => p[0] > 0.35 && p[2] > o.box[0] - 0.08 && p[2] < o.box[2] + 0.08 && p[1] > o.box[1] - 0.06 && p[1] < o.box[3] + 0.06 && this.n(p)[0] > 0.28 }; }
  front(o) { return { d: p => o.d(this.uf(p[0], p[2]), p[1]), near: p => { if (p[2] < this.zf || p[1] < o.box[1] - 0.05 || p[1] > o.box[3] + 0.05) return false; const u = this.uf(p[0], p[2]); return u > o.box[0] - 0.05 && u < o.box[2] + 0.05 && this.archD(p[1], p[2]) > -0.004; } }; }
  rear(o) { return { d: p => o.d(this.ur(p[0], p[2]), p[1]), near: p => { if (p[2] > this.zr || p[1] < o.box[1] - 0.05 || p[1] > o.box[3] + 0.05) return false; const u = this.ur(p[0], p[2]); return u > o.box[0] - 0.05 && u < o.box[2] + 0.05 && this.archD(p[1], p[2]) > -0.004; } }; }
  top(o, ny = 0.45) { return { d: p => o.d(p[2], p[0]), near: p => p[1] > 0.45 && p[2] > o.box[0] - 0.05 && p[2] < o.box[2] + 0.05 && p[0] < o.box[3] + 0.05 && this.n(p)[1] > ny }; }
  // glass at the front and back of the cabin: an outline in (x, y) seen from the front or behind
  screen(o, sg) { return { d: p => o.d(p[0], p[1]), near: p => p[2] * sg > (this.sp.midZ || -0.2) * sg && p[1] > o.box[1] - 0.05 && p[1] < o.box[3] + 0.05 && p[0] < o.box[2] + 0.06 && this.n(p)[2] * sg > 0.12 && this.isCab(p) }; }
  below(y) { return { d: p => p[1] - (typeof y === 'function' ? y(p) : y), near: () => true }; }
  arch(w) { return { d: p => this.archD(p[1], p[2]) - w, near: p => p[0] > 0.5 && this.archD(p[1], p[2]) < w + 0.1 }; }
  // o: { v: a view, m: material, push: metres in (-) or out (+), dir: [x, y, z] instead of along the surface, wall: material of the edges,
  // gap: true draws a panel gap round it, w: part number, on: only over these materials }
  region(o) { this.regions.push(Object.assign({ push: 0 }, o)); return this; }
  seam(v, w) { this.seams.push({ v, w: w || 1 }); return this; }
  // where a line from outside at (z, y) meets the flank, and the like for nose, tail and top: { p, n }
  atSide(z, y) { let lo = 0, hi = 1.4; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (this.F(m, y, z) < 0) lo = m; else hi = m; } const p = [lo, y, z]; return { p, n: this.n(p) }; }
  atTop(z, x) { let lo = 0.4, hi = 4; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (this.F(x, m, z) < 0) lo = m; else hi = m; } const p = [x, lo, z]; return { p, n: this.n(p) }; }
  // the inside of each wheel arch: a turned-in edge, the liner, and the wall behind the wheel
  wells(out) {
    const S = this, ar = S.ar, y0 = S.archY, G = 0.028;
    for (const a of S.axles) {
      const at = t => [y0 + Math.sin(t) * ar, a + Math.cos(t) * ar], ok = t => { const q = at(t); return S.F(S.xi, q[0], q[1]) < 0 && q[0] > S.bot(q[1]) + 0.001; }; let t0 = PI / 2, t1 = PI / 2; while (t0 > -PI / 2 && ok(t0 - 0.004)) t0 -= 0.004; while (t1 < PI * 1.5 && ok(t1 + 0.004)) t1 += 0.004;
      const n = 44, R = []; for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n), q = at(t), x = S.atSide(q[1], q[0]).p[0], c = Math.cos(t), s = Math.sin(t), P = (x2, r) => [Math.max(S.xi, x2), y0 + s * r, a + c * r]; R.push({ L: [P(x, ar), P(x - 0.004, ar - 0.0015), P(x - 0.016, ar - 0.0015), P(x - 0.018, ar + G), P(S.xi, ar + G)], c, s }); }
      const put = (p, n, m) => { const f = cross(sub(p[1], p[0]), sub(p[2], p[0])); if (len(f) < 1e-9) return; if (dot(f, n[0]) + dot(f, n[1]) + dot(f, n[2]) < 0) { p = [p[0], p[2], p[1]]; n = [n[0], n[2], n[1]]; } out.push({ p, n, m, s: [1, 1, 1], w: 0, r: m === 'well' ? WELL : LIP, wall: 1 }); };
      for (let i = 0; i < n; i++) { const A = R[i], B = R[i + 1], N = (q, k) => k === 1 ? unit([-0.9, -q.s * 0.1, -q.c * 0.1]) : unit([k ? 0 : 0.7, -q.s, -q.c]); for (let k = 0; k < 4; k++) { const m = k < 2 ? S.sp.lip || 'paint' : 'well', na = k === 2 ? [-1, 0, 0] : N(A, k ? 2 : 0), nb = k === 2 ? [-1, 0, 0] : N(B, k ? 2 : 0), na2 = k === 2 ? na : N(A, 2), nb2 = k === 2 ? nb : N(B, 2); put([A.L[k], B.L[k], B.L[k + 1]], [na, nb, nb2], m); put([A.L[k], B.L[k + 1], A.L[k + 1]], [na, nb2, na2], m); }
        const lo = z => S.bot(z), X = [1, 0, 0], p = A.L[4], q = B.L[4], p2 = [S.xi, Math.min(p[1], lo(p[2])), p[2]], q2 = [S.xi, Math.min(q[1], lo(q[2])), q[2]]; put([p, q, q2], [X, X, X], 'well'); put([p, q2, p2], [X, X, X], 'well'); }
    }
  }
  make(h = 0.014) {
    const S = this, B = S.box; let M = solid(S.F, B, h); const G = 0.012;
    cut(M, p => p[0], p => { const q = onto(S.F, [0, p[1], p[2]], 3); q[0] = 0; return q; }, null, 0.004); M.t = M.t.filter(t => t.every(i => M.p[i][0] > -1e-4)); for (const p of M.p) if (Math.abs(p[0]) < 1e-3) p[0] = 0;
    const pull = p => { const z = Math.abs(p[0]) < 1e-6; p = onto(S.F, p, 3); if (z) p[0] = 0; return p; };
    cut(M, p => S.archD(p[1], p[2]), pull, p => p[0] > S.xi - 0.04 && S.archD(p[1], p[2]) < 0.1, 0.003); cut(M, p => p[0] - S.xi, null, p => p[1] < 0.5 && S.archD(p[1], p[2]) < 0.03 && Math.abs(p[0] - S.xi) < 0.1);
    M.t = M.t.filter(t => { const c = [0, 1, 2].map(k => (M.p[t[0]][k] + M.p[t[1]][k] + M.p[t[2]][k]) / 3); return !(c[0] > S.xi && S.archD(c[1], c[2]) < 0); });
    for (const r of S.regions) { cut(M, r.v.d, pull, r.v.near); if (r.gap) cut(M, p => r.v.d(p) - G, pull, r.v.near); }
    for (const s of S.seams) { cut(M, s.v.d, pull, p => s.v.near(p) && Math.abs(s.v.d(p)) < 0.05); for (const e of [-G, G]) cut(M, p => s.v.d(p) + e, pull, p => s.v.near(p) && Math.abs(s.v.d(p)) < 0.05); }
    const nn = M.p.map(p => unit(grad(S.F, p))), T = [];
    for (const t of M.t) {
      const c = [0, 1, 2].map(k => (M.p[t[0]][k] + M.p[t[1]][k] + M.p[t[2]][k]) / 3), n = unit(add(add(nn[t[0]], nn[t[1]]), nn[t[2]])); let r = null; if (len(cross(sub(M.p[t[1]], M.p[t[0]]), sub(M.p[t[2]], M.p[t[0]]))) < 2e-9) { T.push(null); continue; }
      { let m = n[1] < -0.72 && c[1] < 0.42 ? 'under' : 'paint'; for (const q of S.regions) if (q.v.near(c) && q.v.d(c) < 0 && (!q.on || q.on.includes(m))) { r = q; m = q.m; } if (!r) r = m === 'under' ? UNDER : SKIN; }
      T.push(r);
    }
    // how near each corner is to a panel gap (1: not near)
    const list = S.seams.map(s => s.v).concat(S.regions.filter(r => r.gap).map(r => r.v)), sd = M.p.map(p => { let b = 1; for (const v of list) if (v.near(p)) b = Math.min(b, Math.abs(v.d(p)) / G); return b; });
    const at = (i, r) => r.push ? add(M.p[i], r.dir || nn[i], r.push) : M.p[i], out = [], E = new Map();
    const dn = r => r.nrm || null;
    M.t.forEach((t, q) => { const r = T[q]; if (!r) return; if (r.drop !== true) out.push({ p: t.map(i => at(i, r)), q: t.map(i => M.p[i]), n: t.map(i => dn(r) || nn[i]), m: r.m, s: r.plain ? [1, 1, 1] : t.map(i => sd[i]), w: r.w || 0, r }); for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], k = a < b ? a * 1e7 + b : b * 1e7 + a, o = E.get(k); if (!o) E.set(k, { a, b, r }); else if (o.r !== r && (o.r.push || r.push || o.r.dir || r.dir)) wall(o.a, o.b, o.r, r); } });
    function wall(a, b, ra, rb) { const p = at(a, ra), q = at(b, ra), s = at(b, rb), u = at(a, rb); if (len(sub(p, u)) + len(sub(q, s)) < 1e-4) return; const deep = (ra.push || 0) < (rb.push || 0) ? ra : rb, n = unit(cross(sub(s, p), sub(u, q))), m = deep.wall || deep.m; /* the wall faces the deeper side */ const N = [n, n, n]; out.push({ p: [q, p, u], n: N, m, s: [1, 1, 1], w: deep.w || 0, r: deep, wall: 1 }, { p: [q, u, s], n: N, m, s: [1, 1, 1], w: deep.w || 0, r: deep, wall: 1 }); }
    for (const t of out) if (t.wall) { const f = unit(cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]))); t.n = [f, f, f]; }
    smoothWalls(out); S.wells(out); S.tris = out; S.mesh = M; return out;
  }
}
const PI = Math.PI, LIP = { m: 'paint', push: 0, plain: 1 }, SKIN = { m: 'paint', push: 0 }, UNDER = { m: 'under', push: 0, plain: 1 }, WELL = { m: 'well', push: 0, plain: 1 };
function smoothWalls(L) { const at = new Map(), K = p => p.map(x => Math.round(x * 5e3)).join(); for (const t of L) if (t.wall) for (const p of t.p) { const k = K(p); if (!at.has(k)) at.set(k, []); at.get(k).push(t.n[0]); } for (const t of L) if (t.wall) { const f = t.n[0]; t.n = t.p.map(p => { let n = [0, 0, 0]; for (const e of at.get(K(p))) if (dot(e, f) > 0.75) n = add(n, e); return unit(n); }); } }
