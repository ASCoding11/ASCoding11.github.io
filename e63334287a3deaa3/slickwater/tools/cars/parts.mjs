/*
 * Small parts made of plain shapes, for what is fixed to a carved body: handles, mirrors, seats, plates, wheels. A Bag collects triangles
 * { p, n, m (material name), s (seam distance), w (which part, for damage) }. Faces are smoothed where they meet at less than `crease`.
 */
import { add, sub, cross, dot, unit, len, lerp, clamp } from './kit.mjs';
const PI = Math.PI;
export function place(x, y, z, yaw = 0, pitch = 0, roll = 0) {   // roll, then pitch, then yaw
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  return p => { let a = p[0] * cr - p[1] * sr, b = p[0] * sr + p[1] * cr, c = p[2]; const b2 = b * cp - c * sp, c2 = b * sp + c * cp; return [x + a * cy + c2 * sy, y + b2, z - a * sy + c2 * cy]; };
}
// puts a flat drawing (across, up, out) on a surface: at point p, facing n
export function onSurface(p, n, off = 0, roll = 0) { n = unit(n); let u = unit(cross([0, 1, 0], n)), v = cross(n, u); if (roll) { const c = Math.cos(roll), s = Math.sin(roll), u2 = add([u[0] * c, u[1] * c, u[2] * c], v, s); v = add([v[0] * c, v[1] * c, v[2] * c], u, -s); u = u2; } return q => add(add(add(add(p, u, q[0]), v, q[1]), n, q[2]), n, off); }
export class Bag {
  constructor() { this.t = []; this.g = 0; this.w = 0; }
  group() { this.g++; return this; }
  tri(a, b, c, m, n) { this.t.push({ p: [a, b, c], m, g: this.g, n0: n, w: this.w }); }
  quad(a, b, c, d, m) { if (len(sub(a, c)) <= len(sub(b, d))) { this.tri(a, b, c, m); this.tri(a, c, d, m); } else { this.tri(a, b, d, m); this.tri(b, c, d, m); } }
  sheet(R, m, flip) { for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < R[i].length - 1; j++) { const s = typeof m === 'function' ? m(i, j) : m; if (!s) continue; if (flip) this.quad(R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1], s); else this.quad(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j], s); } return this; }
  move(from, f) { for (let i = from; i < this.t.length; i++) this.t[i].p = this.t[i].p.map(f); return this; }
  // a box with rounded edges, its middle at 0
  rbox(w, h, d, r, m, at, steps = 2) {
    this.group(); const n0 = this.t.length, H = [w / 2, h / 2, d / 2]; r = Math.min(r, H[0] * 0.98, H[1] * 0.98, H[2] * 0.98); const G = []; for (let i = 0; i <= steps; i++) { const a = i / steps * PI / 4; G.push(Math.tan(a)); }
    const line = k => { const L = []; for (let i = steps; i >= 0; i--) L.push([-1, -G[i]]); for (let i = 0; i <= steps; i++) L.push([1, G[i]]); return L; };
    const L = line(); for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, R = L.map(a => L.map(b => { const q = [0, 0, 0]; q[ax] = sg; q[u] = a[1]; q[v] = b[1]; const e = unit(q), o = [0, 0, 0]; o[ax] = sg * (H[ax] - r); o[u] = a[0] * (H[u] - r); o[v] = b[0] * (H[v] - r); return add(o, e, r); })); this.sheet(R, m, sg > 0); }
    return at ? this.move(n0, at) : this;
  }
  // turned on the x axis: prof [[radius, x], ...]. Going outward it faces +x; coming back it faces outward
  turn(prof, n, m, at, a0, a1) {
    this.group(); const n0 = this.t.length, full = a0 == null, R = []; if (full) { a0 = 0; a1 = 2 * PI; }
    for (let i = 0; i <= n; i++) { const a = full && i === n ? 0 : a0 + (a1 - a0) * i / n, c = Math.cos(a), s = Math.sin(a); R.push(prof.map(p => [p[1], p[0] * c, p[0] * s])); }
    for (let i = 0; i < n; i++) for (let j = 0; j < prof.length - 1; j++) { const S = typeof m === 'string' ? m : m[j]; if (!S) continue; const A = R[i][j], B = R[i][j + 1], C = R[i + 1][j + 1], D = R[i + 1][j]; if (prof[j][0] < 1e-5) this.tri(A, B, C, S); else if (prof[j + 1][0] < 1e-5) this.tri(A, B, D, S); else this.quad(A, B, C, D, S); }
    return at ? this.move(n0, at) : this;
  }
  // a section swept along points: sec [[across, out], ...] from right to left, N: outward at each point
  sweep(P, N, sec, m, o = {}) {
    this.group(); const n = P.length, R = []; for (let i = 0; i < n; i++) { const a = P[o.closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = unit(sub(b, a)), u = unit(cross(t, N[i])), v = unit(cross(u, t)); R.push(sec.map(q => add(add(P[i], u, q[0]), v, q[1]))); } if (o.closed) R.push(R[0]);
    this.sheet(R, m); if (o.caps && !o.closed) for (const e of [[R[0], 0], [R[n - 1], 1]]) for (let j = 1; j < sec.length - 1; j++) e[1] ? this.tri(e[0][0], e[0][j + 1], e[0][j], m) : this.tri(e[0][0], e[0][j], e[0][j + 1], m); return this;
  }
  tube(P, r, n, m, closed) { const N = P.map((p, i) => { const t = unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])); return Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; }), sec = []; for (let i = 0; i <= n; i++) sec.push([-Math.cos(i / n * 2 * PI) * r, Math.sin(i / n * 2 * PI) * r]); return this.sweep(P, N, sec, m, { closed, caps: true }); }
  // a flat shape with thickness: outline [[x, y], ...] anticlockwise (convex, or seen well from its first point), front at z = 0
  slab(Q, d, m, at) { this.group(); const n0 = this.t.length, n = Q.length; let cx = 0, cy = 0; Q.forEach(q => { cx += q[0] / n; cy += q[1] / n; }); for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n]; this.tri([cx, cy, 0], [a[0], a[1], 0], [b[0], b[1], 0], m); this.tri([cx, cy, -d], [b[0], b[1], -d], [a[0], a[1], -d], m); this.quad([a[0], a[1], 0], [a[0], a[1], -d], [b[0], b[1], -d], [b[0], b[1], 0], m); } return at ? this.move(n0, at) : this; }
  text(str, at, cw, ch, b, m) { const n = str.length, N = unit(cross(sub(at([1, 0, 0]), at([0, 0, 0])), sub(at([0, 1, 0]), at([0, 0, 0])))); [...str].forEach((c, i) => (GLYPH[c] || []).forEach(L0 => { const L = [L0[0]]; for (let e = 1; e < L0.length; e++) { const a = L0[e - 1], d = L0[e], k = Math.max(1, Math.ceil(Math.hypot((d[0] - a[0]) * cw * 0.66, (d[1] - a[1]) * ch) / Math.max(0.035, ch * 0.16))); for (let g = 1; g <= k; g++) L.push([lerp(a[0], d[0], g / k), lerp(a[1], d[1], g / k)]); } const P = L.map(p => at([(i - n / 2 + 0.5) * cw + (p[0] - 0.5) * cw * 0.66, (p[1] - 0.5) * (ch - b), 0])), k = P.length - 1; P[0] = add(P[0], unit(sub(P[0], P[1])), b / 2); P[k] = add(P[k], unit(sub(P[k], P[k - 1])), b / 2); this.sweep(P, P.map(() => N), [[-b / 2, 0], [b / 2, 0]], m); })); return this; }
  // smooth normals
  finish(crease = 40) {
    const co = Math.cos(crease * PI / 180), at = new Map(), K = (p, g) => Math.round(p[0] * 5e3) + ',' + Math.round(p[1] * 5e3) + ',' + Math.round(p[2] * 5e3) + ',' + g; this.t = this.t.filter(t => { t.f = cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0])); const l = len(t.f); if (l < 1e-10) return false; t.u = t.f.map(x => x / l); return true; });
    for (const t of this.t) if (!t.n) for (const p of t.p) { const k = K(p, t.g); if (!at.has(k)) at.set(k, []); at.get(k).push(t); }
    for (const t of this.t) if (!t.n) t.n = t.p.map(p => { let n = [0, 0, 0]; for (const e of at.get(K(p, t.g))) if (dot(e.u, t.u) > co) n = add(n, e.f); return unit(n); }); return this.t;
  }
}
const O0 = [[0.5, 1], [0.16, 0.9], [0, 0.62], [0, 0.38], [0.16, 0.1], [0.5, 0], [0.84, 0.1], [1, 0.38], [1, 0.62], [0.84, 0.9], [0.5, 1]], S6 = [[0.86, 0.93], [0.5, 1], [0.16, 0.8], [0.02, 0.4], [0.14, 0.09], [0.5, 0], [0.86, 0.1], [0.98, 0.32], [0.84, 0.54], [0.5, 0.6], [0.16, 0.5], [0.03, 0.34]], C0 = [[0.96, 0.82], [0.78, 0.96], [0.5, 1], [0.16, 0.9], [0, 0.62], [0, 0.38], [0.16, 0.1], [0.5, 0], [0.78, 0.04], [0.96, 0.18]], P0 = [[0, 0], [0, 1], [0.68, 1], [0.94, 0.88], [0.94, 0.62], [0.68, 0.48], [0, 0.48]];
export const GLYPH = {
  0: [O0], 1: [[[0.2, 0.76], [0.56, 1], [0.56, 0]]], 2: [[[0.05, 0.74], [0.2, 0.94], [0.5, 1], [0.82, 0.92], [0.93, 0.72], [0.8, 0.5], [0.02, 0], [1, 0]]], 3: [[[0.05, 0.88], [0.35, 1], [0.75, 0.96], [0.9, 0.76], [0.75, 0.57], [0.4, 0.53], [0.8, 0.47], [0.97, 0.26], [0.8, 0.05], [0.4, 0], [0.02, 0.12]]], 4: [[[0.74, 0], [0.74, 1], [0, 0.28], [1, 0.28]]],
  5: [[[0.9, 1], [0.18, 1], [0.1, 0.55], [0.5, 0.64], [0.86, 0.54], [0.97, 0.3], [0.82, 0.06], [0.45, 0], [0.03, 0.1]]], 6: [S6], 7: [[[0, 1], [1, 1], [0.36, 0]]], 8: [[[0.5, 1], [0.17, 0.92], [0.1, 0.75], [0.24, 0.58], [0.5, 0.53], [0.76, 0.58], [0.9, 0.75], [0.83, 0.92], [0.5, 1]], [[0.5, 0.53], [0.12, 0.44], [0, 0.25], [0.14, 0.05], [0.5, 0], [0.86, 0.05], [1, 0.25], [0.88, 0.44], [0.5, 0.53]]], 9: [S6.map(p => [1 - p[0], 1 - p[1]])],
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.17, 0.32], [0.83, 0.32]]], B: [[[0, 0], [0, 1], [0.55, 1], [0.86, 0.92], [0.92, 0.76], [0.82, 0.59], [0.5, 0.53], [0, 0.53]], [[0.5, 0.53], [0.88, 0.46], [1, 0.26], [0.9, 0.07], [0.55, 0], [0, 0]]], C: [C0], D: [[[0, 0], [0, 1], [0.55, 1], [0.88, 0.86], [1, 0.6], [1, 0.4], [0.88, 0.14], [0.55, 0], [0, 0]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.8, 0.52]]], F: [[[1, 1], [0, 1], [0, 0]], [[0, 0.52], [0.8, 0.52]]],
  G: [C0.concat([[0.96, 0.46], [0.58, 0.46]])], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.52], [1, 0.52]]], I: [[[0.5, 1], [0.5, 0]]], J: [[[0.8, 1], [0.8, 0.25], [0.62, 0.03], [0.35, 0], [0.1, 0.12], [0.05, 0.3]]], K: [[[0, 0], [0, 1]], [[0.95, 1], [0, 0.42]], [[0.32, 0.62], [1, 0]]], L: [[[0, 1], [0, 0], [1, 0]]], M: [[[0, 0], [0, 1], [0.5, 0.3], [1, 1], [1, 0]]], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], O: [O0], P: [P0], Q: [O0, [[0.6, 0.28], [1, -0.05]]], R: [P0, [[0.52, 0.48], [1, 0]]],
  S: [[[0.94, 0.84], [0.72, 0.98], [0.4, 1], [0.12, 0.9], [0.06, 0.72], [0.2, 0.57], [0.8, 0.43], [0.95, 0.26], [0.86, 0.08], [0.55, 0], [0.22, 0.03], [0.03, 0.17]]], T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], U: [[[0, 1], [0, 0.32], [0.14, 0.08], [0.5, 0], [0.86, 0.08], [1, 0.32], [1, 1]]], V: [[[0, 1], [0.5, 0], [1, 1]]], W: [[[0, 1], [0.25, 0], [0.5, 0.75], [0.75, 0], [1, 1]]], X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]], Y: [[[0, 1], [0.5, 0.48], [1, 1]], [[0.5, 0.48], [0.5, 0]]], Z: [[[0, 1], [1, 1], [0, 0], [1, 0]]], '-': [[[0.15, 0.5], [0.85, 0.5]]], ' ': []
};
