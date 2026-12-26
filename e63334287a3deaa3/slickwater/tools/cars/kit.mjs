/*
 * The kit the cars are carved with (tools/cars/README.md). Everything in metres; x to the car's left, y up, z to the nose; z = 0 is
 * halfway between the axles, y = 0 the road. Only the left half (x >= 0) is made, then mirrored.
 *
 *   curve(points, soft)        a line drawn with straight pieces, its corners rounded over `soft` metres
 *   skin(lines, soft, ...)     a surface from such lines: each says where it runs and how far out it stands
 *   solid(field, box, h)       the surface where field(x, y, z) = 0 as triangles that lie exactly on it
 *   Outline                    a closed shape with rounded corners drawn in some view; cut(mesh, fn) cuts triangles along it
 */
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;

export const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// round joins of two solids: k is how wide the rounding is (its curve has no kink in it, so highlights run smoothly over it)
export const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * h * k / 6; }, smin = (a, b, k) => -smax(-a, -b, k);

function polyAt(P, x) { const n = P.length; if (x <= P[0][0]) { const s = (P[1][1] - P[0][1]) / (P[1][0] - P[0][0]); return P[0][1] + (x - P[0][0]) * s; } for (let i = 1; i < n; i++) if (x <= P[i][0] || i === n - 1) { const a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1e-9); } }
// points: [[x, value], ...]. Returns f(x). soft: how far the corners are rounded (metres); a point's own third number overrides it
export function curve(P, soft = 0.08) {
  if (typeof P === 'number') return () => P; if (typeof P === 'function') return P; if (P.length === 1) return () => P[0][1];
  const a = P[0][0] - 0.6, b = P[P.length - 1][0] + 0.6, st = 0.01, n = Math.ceil((b - a) / st) + 1, T = new Float64Array(n), S = P.map(p => [p[0], p[2] || soft]);
  for (let i = 0; i < n; i++) {
    const x = a + i * st, s = Math.max(0.004, polyAt(S, clamp(x, P[0][0], P[P.length - 1][0]))); let w = 0, v = 0; for (let k = -12; k <= 12; k++) { const g = Math.exp(-k * k / 32); w += g; v += g * polyAt(P, x + k * s / 4); } T[i] = v / w;
  }
  return x => { const u = clamp((x - a) / st, 1, n - 2.001), i = Math.floor(u), f = u - i, p0 = T[i - 1], p1 = T[i], p2 = T[i + 1], p3 = T[i + 2]; return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); };
}
// lines: [{ at: across coordinate as a curve over `a`, v: value as a curve over `a`, s: softness of the fold there }, ...], in growing `at`.
// Gives f(a, b): the value at a along the lines and b across them, from a table (smooth both ways)
export function skin(lines, a0, a1, b0, b1, soft = 0.05, sa = 0.02, sb = 0.005) {
  const L = lines.map(l => ({ at: curve(l.at, l.soft || 0.15), v: curve(l.v, l.soft || 0.15), s: curve(l.s == null ? soft : l.s, 0.1) })), na = Math.ceil((a1 - a0) / sa) + 1, nb = Math.ceil((b1 - b0) / sb) + 1, T = new Float32Array(na * nb), raw = new Float64Array(nb);
  for (let i = 0; i < na; i++) {
    const a = a0 + i * sa, P = L.map(l => [l.at(a), l.v(a), l.s(a)]); for (let q = 1; q < P.length; q++) if (P[q][0] < P[q - 1][0] + 0.002) P[q][0] = P[q - 1][0] + 0.002;
    const S = P.map(p => [p[0], p[2]]); for (let j = 0; j < nb; j++) { const b = b0 + j * sb, s = Math.max(0.003, polyAt(S, clamp(b, P[0][0], P[P.length - 1][0]))); let w = 0, v = 0; for (let k = -9; k <= 9; k++) { const g = Math.exp(-k * k / 18); w += g; v += g * polyAt(P, b + k * s / 3); } T[i * nb + j] = v / w; }
  }
  const W = f => [(-f * f * f + 3 * f * f - 3 * f + 1) / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6, f * f * f / 6];
  return (a, b) => { const u = clamp((a - a0) / sa, 1, na - 2.001), v = clamp((b - b0) / sb, 1, nb - 2.001), i = Math.floor(u), j = Math.floor(v), A = W(u - i), B = W(v - j); let r = 0; for (let p = 0; p < 4; p++) { const o = (i - 1 + p) * nb + j - 1; r += A[p] * (B[0] * T[o] + B[1] * T[o + 1] + B[2] * T[o + 2] + B[3] * T[o + 3]); } return r; };
}
// a surface given as "how far out" becomes a distance: divided by how steep it is
export const height = (f, a, b, v) => { const e = 0.004, s = f(a, b), p = (f(a + e, b) - s) / e, q = (f(a, b + e) - s) / e; return (v - s) / Math.sqrt(1 + Math.min(p * p + q * q, 60)); };

export function grad(F, p, e = 0.0015) { const x = p[0], y = p[1], z = p[2]; return [(F(x + e, y, z) - F(x - e, y, z)) / (2 * e), (F(x, y + e, z) - F(x, y - e, z)) / (2 * e), (F(x, y, z + e) - F(x, y, z - e)) / (2 * e)]; }
export function onto(F, p, n = 4) { for (let i = 0; i < n; i++) { const f = F(p[0], p[1], p[2]); if (Math.abs(f) < 1e-6) break; const g = grad(F, p), l = dot(g, g); if (l < 1e-6) break; p = add(p, g, -clamp(f / l, -0.02, 0.02)); } return p; }

// triangles: { p: [[x, y, z], ...], t: [[a, b, c], ...], and per triangle whatever cut() and the makers add }
export function solid(F, box, h) {
  const [x0, y0, z0, x1, y1, z1] = box, nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, V = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => (k * ny + j) * nx + i, B = 5;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {   // blocks well away from the surface are skipped
    const c = F(x0 + (i + B / 2) * h, y0 + (j + B / 2) * h, z0 + (k + B / 2) * h), far = Math.abs(c) > h * B * 1.9;
    for (let c2 = k; c2 < Math.min(nz, k + B); c2++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[id(a, b, c2)] = far ? c : F(x0 + a * h, y0 + b * h, z0 + c2 * h);
  }
  const at = new Int32Array(nx * ny * nz).fill(-1), P = [], T = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, c = [], sx = 0, sy = 0, sz = 0, n = 0; for (let q = 0; q < 8; q++) { const v = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; c.push(v); if (v < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (let q = 0; q < 8; q++) for (let ax = 1; ax < 8; ax <<= 1) { if (q & ax) continue; const r = q | ax; if ((c[q] < 0) === (c[r] < 0)) continue; const f = c[q] / (c[q] - c[r]); sx += (q & 1) + (ax === 1 ? f : 0); sy += (q >> 1 & 1) + (ax === 2 ? f : 0); sz += (q >> 2) + (ax === 4 ? f : 0); n++; }
    at[id(i, j, k)] = P.length; P.push([x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h]);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) { T.push([a, c, b], [a, d, c]); } else T.push([a, b, c], [a, c, d]); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = V[id(i, j, k)] < 0;
    if (v !== V[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !v);
    if (v !== V[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !v);
    if (v !== V[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !v);
  }
  for (let i = 0; i < P.length; i++) P[i] = onto(F, P[i]);
  return { p: P, t: T };
}
// cut every triangle that fn's zero line crosses. pull(p): puts a new corner back on the surface. near(p): only there (optional).
// Points within `snap` of the line are moved onto it, so no slivers are left
export function cut(M, fn, pull, near, snap = 0.0016) {
  const g = new Float64Array(M.p.length); for (let i = 0; i < g.length; i++) { g[i] = near && !near(M.p[i]) ? NaN : fn(M.p[i]); if (Math.abs(g[i]) < snap) { if (pull && Math.abs(g[i]) > 1e-5) { const p = slide(M.p[i], fn, pull); if (p && len(sub(p, M.p[i])) < snap * 3) { M.p[i] = p; g[i] = 0; } } else g[i] = 0; } }
  const mid = new Map(), out = [], G = Array.from(g);
  const split = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; let m = mid.get(k); if (m != null) return m; let lo = 0, hi = 1, A = M.p[a], B = M.p[b], s = G[a] < 0; let p; for (let i = 0; i < 12; i++) { const q = i ? (lo + hi) / 2 : G[a] / (G[a] - G[b]); p = add(A, sub(B, A), q); if (pull) p = pull(p); if ((fn(p) < 0) === s) lo = q; else hi = q; } m = M.p.length; M.p.push(p); G.push(0); mid.set(k, m); return m; };
  for (const t of M.t) {
    const s = t.map(i => isNaN(G[i]) ? 0 : Math.sign(G[i])); if (s.some(x => x < 0) && s.some(x => x > 0) && !t.some(i => isNaN(G[i]))) {
      const z = s.indexOf(0); if (z >= 0) { const a = t[z], b = t[(z + 1) % 3], c = t[(z + 2) % 3], m = split(b, c); out.push([a, b, m], [a, m, c]); continue; }
      const o = s[0] === s[1] ? 2 : s[1] === s[2] ? 0 : 1, a = t[o], b = t[(o + 1) % 3], c = t[(o + 2) % 3], m = split(a, b), n = split(a, c); out.push([a, m, n]); if (len(sub(M.p[m], M.p[c])) < len(sub(M.p[n], M.p[b]))) out.push([m, b, c], [m, c, n]); else out.push([m, b, n], [b, c, n]);
    } else out.push(t);
  }
  M.t = out; return M;
}
function slide(p, fn, pull) { for (let i = 0; i < 5; i++) { const f = fn(p); if (Math.abs(f) < 1e-5) return p; const e = 0.001, q = [fn([p[0] + e, p[1], p[2]]) - f, fn([p[0], p[1] + e, p[2]]) - f, fn([p[0], p[1], p[2] + e]) - f].map(x => x / e), l = dot(q, q); if (l < 0.02) return null; p = pull(add(p, q, -f / l)); } return Math.abs(fn(p)) < 2e-4 ? p : null; }

// ------------------------------------------------------------------ outlines
// points: [[a, b, r], ...] with a rounding radius each (r is the default); f(a, b) < 0 inside. open: a line, not a shape (its distance)
export class Outline {
  constructor(P, r = 0.02, open = false) {
    const Q = [], n = P.length; this.open = open; this.raw = P;
    P.forEach((p, i) => {
      if (open && (i === 0 || i === n - 1)) { Q.push([p[0], p[1]]); return; }
      const a = P[(i + n - 1) % n], b = P[(i + 1) % n], ua = [a[0] - p[0], a[1] - p[1]], ub = [b[0] - p[0], b[1] - p[1]], la = Math.hypot(...ua), lb = Math.hypot(...ub), co = clamp((ua[0] * ub[0] + ua[1] * ub[1]) / (la * lb), -0.9999, 0.9999), half = Math.acos(co) / 2;
      let rr = p[2] == null ? r : p[2], d = rr / Math.tan(half), dm = Math.min(la, lb) * 0.49; if (d > dm) d = dm; if (d < 1e-4 || half > 1.55) { Q.push([p[0], p[1]]); return; }
      const A = [p[0] + ua[0] / la * d, p[1] + ua[1] / la * d], B = [p[0] + ub[0] / lb * d, p[1] + ub[1] / lb * d], m = Math.max(2, Math.ceil((Math.PI - 2 * half) / 0.2)), w = Math.sin(half); // a rational curve: a true circle
      for (let k = 0; k <= m; k++) { const t = k / m, b0 = (1 - t) * (1 - t), b1 = 2 * t * (1 - t) * w, b2 = t * t, s = b0 + b1 + b2; Q.push([(b0 * A[0] + b1 * p[0] + b2 * B[0]) / s, (b0 * A[1] + b1 * p[1] + b2 * B[1]) / s]); }
    }); this.q = Q; const xs = Q.map(p => p[0]), ys = Q.map(p => p[1]); this.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  d(a, b) {
    const Q = this.q, n = Q.length; let best = 1e9, inside = false, sg = 1;
    for (let i = this.open ? 1 : 0; i < n; i++) { const p = Q[(i + n - 1) % n], q = Q[i], dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy || 1e-12, t = clamp(((a - p[0]) * dx + (b - p[1]) * dy) / l, 0, 1), e = (a - p[0] - dx * t) ** 2 + (b - p[1] - dy * t) ** 2; if (e < best - 1e-12) { best = e; if (this.open) sg = dx * (b - p[1]) - dy * (a - p[0]) < 0 ? -1 : 1; } if (!this.open && (p[1] > b) !== (q[1] > b) && a < (q[0] - p[0]) * (b - p[1]) / (q[1] - p[1]) + p[0]) inside = !inside; }
    best = Math.sqrt(best); return this.open ? best * sg : inside ? -best : best;   // (an open line: which side of it)
  }
}

// ------------------------------------------------------------------ simplify, with creases and materials kept
// L: a list of triangles { p: [3 points], n: [3 normals], m: material, s: [3 seam distances], ... }. Returns { v: [{ p, n, s, m }], i: [indices] }
export function weld(L) {
  const at = new Map(), v = [], ix = []; for (const t of L) for (let c = 0; c < 3; c++) { const p = t.p[c], n = t.n[c], s = t.s ? t.s[c] : 1, k = Math.round(p[0] * 2e4) + ',' + Math.round(p[1] * 2e4) + ',' + Math.round(p[2] * 2e4) + ',' + Math.round(n[0] * 200) + ',' + Math.round(n[1] * 200) + ',' + Math.round(n[2] * 200) + ',' + t.m + ',' + (t.w || 0) + ',' + Math.round(s * 50); let e = at.get(k); if (e == null) { at.set(k, e = v.length); v.push({ p, n, s, m: t.m, w: t.w || 0 }); } ix.push(e); }
  return { v, i: ix };
}
// The points that give the outlines between two materials their shape (windows, lamps, grilles), to within eps: the simplifier weighs a lost corner of a
// window against the whole flat side round it and finds it small. So these stay where they are (Douglas and Peucker's way of thinning a line)
export function corners(M, eps) {
  const n = M.v.length, id = new Uint32Array(n), at = new Map(), pos = []; M.v.forEach((q, i) => { const k = q.p.map(x => Math.round(x * 2e4)).join(); let e = at.get(k); if (e == null) { at.set(k, e = pos.length); pos.push(q.p); } id[i] = e; });
  const E = new Map(), N = new Map(), keep = new Set(), link = (a, b) => { if (!N.has(a)) N.set(a, new Set()); N.get(a).add(b); }; for (let i = 0; i < M.i.length; i += 3) for (let c = 0; c < 3; c++) { const a = id[M.i[i + c]], b = id[M.i[i + (c + 1) % 3]]; if (a === b) continue; const k = a < b ? a * 4194304 + b : b * 4194304 + a, m = M.v[M.i[i]].m, e = E.get(k); if (e == null) E.set(k, m); else if (e !== m) { link(a, b); link(b, a); } }
  const done = new Set(), ek = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a, off = (p, a, b) => { const d = sub(b, a), l = dot(d, d), t = l ? clamp(dot(sub(p, a), d) / l, 0, 1) : 0; return len(sub(p, add(a, d, t))); };
  const thin = L => { const st = [[0, L.length - 1]]; keep.add(L[0]); keep.add(L[L.length - 1]); while (st.length) { const [a, b] = st.pop(); let w = -1, best = eps; for (let i = a + 1; i < b; i++) { const d = off(pos[L[i]], pos[L[a]], pos[L[b]]); if (d > best) { best = d; w = i; } } if (w > 0) { keep.add(L[w]); st.push([a, w], [w, b]); } } };
  const walk = (a, b) => { const L = [a, b]; done.add(ek(a, b)); for (;;) { const q = L[L.length - 1]; if (N.get(q).size !== 2 || q === a) return L; const c = [...N.get(q)].find(x => !done.has(ek(q, x))); if (c == null) return L; done.add(ek(q, c)); L.push(c); } };
  const go = L => { let l = 0; for (let i = 1; i < L.length; i++) l += len(sub(pos[L[i]], pos[L[i - 1]])); if (l < eps * 3) return; if (L[0] === L[L.length - 1]) { let w = 1; for (let i = 1; i < L.length; i++) if (len(sub(pos[L[i]], pos[L[0]])) > len(sub(pos[L[w]], pos[L[0]]))) w = i; thin(L.slice(0, w + 1)); thin(L.slice(w)); } else thin(L); };
  for (const [a, s] of N) if (s.size !== 2) for (const b of s) if (!done.has(ek(a, b))) go(walk(a, b)); for (const [a, s] of N) for (const b of s) if (!done.has(ek(a, b))) go(walk(a, b));
  return Uint8Array.from(M.v, (q, i) => keep.has(id[i]) ? 1 : 0);
}
export function simplify(M, target, err, o = {}) {
  const n = M.v.length, P = new Float32Array(n * 3), A = new Float32Array(n * 5), I = new Uint32Array(M.i); M.v.forEach((q, i) => { P.set(q.p, i * 3); A.set([q.n[0], q.n[1], q.n[2], q.s, q.m * 0.05], i * 5); }); const nw = o.normal == null ? 0.05 : o.normal;
  const [r, e] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, 5, [nw, nw, nw, o.seam == null ? 0.008 : o.seam, 0], o.corners ? corners(M, o.corners) : null, Math.min(Math.floor(target) * 3, I.length), err, ['ErrorAbsolute', ...(o.flags || [])]);
  return compact({ v: M.v, i: Array.from(r), e });
}
export function compact(M) { const at = new Map(), v = []; const i = M.i.map(k => { let e = at.get(k); if (e == null) { at.set(k, e = v.length); v.push(M.v[k]); } return e; }); return { v, i, e: M.e }; }

// ------------------------------------------------------------------ occlusion: how much of the sky each corner sees
export function occlude(M, blockers, o = {}) {
  const T = []; for (let i = 0; i < blockers.i.length; i += 3) T.push([blockers.v[blockers.i[i]].p, blockers.v[blockers.i[i + 1]].p, blockers.v[blockers.i[i + 2]].p]); const C = 0.12, G = new Map(), K = (a, b, c) => (a + 64) * 65536 + (b + 64) * 256 + c + 64;
  T.forEach((t, q) => { const lo = [0, 1, 2].map(k => Math.floor(Math.min(t[0][k], t[1][k], t[2][k]) / C)), hi = [0, 1, 2].map(k => Math.floor(Math.max(t[0][k], t[1][k], t[2][k]) / C)); for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) { const k = K(a, b, c); if (!G.has(k)) G.set(k, []); G.get(k).push(q); } });
  const hit = (O, D, max) => {   // walk the cells along the ray
    let c = O.map(x => Math.floor(x / C)), st = D.map(x => x > 0 ? 1 : -1), tm = [0, 1, 2].map(k => Math.abs(D[k]) < 1e-9 ? 1e9 : ((c[k] + (D[k] > 0 ? 1 : 0)) * C - O[k]) / D[k]), dt = D.map(x => Math.abs(x) < 1e-9 ? 1e9 : C / Math.abs(x)), t0 = 0;
    while (t0 < max) { const L = G.get(K(c[0], c[1], c[2])); if (L) for (const q of L) { const t = T[q], e1 = sub(t[1], t[0]), e2 = sub(t[2], t[0]), h = cross(D, e2), a = dot(e1, h); if (Math.abs(a) < 1e-12) continue; const f = 1 / a, s = sub(O, t[0]), u = f * dot(s, h); if (u < 0 || u > 1) continue; const w = cross(s, e1), v = f * dot(D, w); if (v < 0 || u + v > 1) continue; const d = f * dot(e2, w); if (d > 0.0005 && d < max) return d; } const k = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : (tm[1] < tm[2] ? 1 : 2); t0 = tm[k]; tm[k] += dt[k]; c[k] += st[k]; } return 0;
  };
  const R = o.rays || 48, dirs = []; for (let i = 0; i < R; i++) { const u = (i + 0.5) / R, a = i * 2.399963; dirs.push([Math.cos(a) * Math.sqrt(1 - u * u), u, Math.sin(a) * Math.sqrt(1 - u * u)]); }
  // looked at from a little way inside each face that meets there, so that a corner beside a wall doesn't darken a whole wide panel
  const near = M.v.map(() => []); for (let i = 0; i < M.i.length; i += 3) { const t = [M.i[i], M.i[i + 1], M.i[i + 2]], c = [0, 1, 2].map(k => (M.v[t[0]].p[k] + M.v[t[1]].p[k] + M.v[t[2]].p[k]) / 3); for (const j of t) if (near[j].length < 6) { const p = M.v[j].p, d = sub(c, p), l = len(d); near[j].push(add(p, d, l > 0.16 ? 0.13 / l : 0.35 * Math.min(1, l / 0.16))); } }
  for (let vi = 0; vi < M.v.length; vi++) { const v = M.v[vi], Q = near[vi].length ? near[vi] : [v.p]; let di = 0;
    const n = v.n, up = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], a = unit(cross(up, n)), b = cross(n, a); let s = 0, w = 0;
    for (const d of dirs) { const O = add(Q[di++ % Q.length], n, 0.003), D = [a[0] * d[0] + n[0] * d[1] + b[0] * d[2], a[1] * d[0] + n[1] * d[1] + b[1] * d[2], a[2] * d[0] + n[2] * d[1] + b[2] * d[2]], k = d[1]; w += k; let max = o.far || 1.2, gr = 1; if (D[1] < -0.02) { const t = O[1] / -D[1]; if (t < max) max = t; gr = 0.25 + 0.75 * clamp(t / 1.2, 0, 1); } if (!hit(O, D, max)) s += k * gr; }
    v.ao = s / w;
  }
  return M;
}
