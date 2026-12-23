/*
 * Chromaflage's furniture and fittings: the shapes the nine maps are drawn with (index.html loads this before its own script).
 * Props vs Hunters (../odd-one-out/) loads this file too and builds its own objects from the same pieces, so check both games after a change.
 *
 *   const S = window.CFShapes(THREE);   S.hi = true on High graphics, false on Fast and phones (the same shapes in fewer triangles)
 *
 * The rooms are still made of boxes, and those boxes are still what bodies bump into, what the bots see and what the bots' paint is
 * copied from (Builder in index.html). Nothing in here changes one of them: a shape only decides what is DRAWN in a box's place, and it
 * fills that box to within a few centimetres, so whatever hid behind it, under it or against it before still does.
 *
 *   S.G()                an empty shape. rbox, turn, tube, beam, slab, pillow, leaf ... each add a piece to one (first argument)
 *   S.part(key, fn)      a finished shape, made once and reused: fn(g) fills it in, in metres, standing on y = 0 and facing +z
 *   S.bake(bucket, part, matrix, scale, def)   adds a finished shape to one of the map's meshes, working out its texture positions:
 *                        patterned cloth and wood lie on it the way they lay on the box (flat on, by the way each triangle faces), so the
 *                        eyedropper and the pictures agree. A piece made with g.grain = 1 has its grain turned to run up it.
 *   S.chair, S.sofa, S.bed, S.unit, S.table ...  the furniture: each gives back its shapes by the material they are for
 *   S.bevel(box, r)      the same box with softened edges
 *   S.run(...)           a length of moulding (skirting, dado rail, cornice, door casing)
 *   S.relief(...)        a painted shelf front made solid: books, tins and tubs stand out of the shelves they are painted on. The
 *                        painters in index.html write down where they drew each thing (rel())
 */
window.CFShapes = function (THREE) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, S = { hi: true }, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const rand = (s) => { s = s >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // ---- a shape being made: points with normals, and triangles. how: 0 flat on by the way it faces, 1 the same with the grain turned, 2 its own u and v
  class Shape {
    constructor() { this.P = []; this.N = []; this.U = []; this.I = []; this.H = []; this.grain = 0; this.own = false; }
    v(x, y, z, nx, ny, nz, u, w) { this.P.push(x, y, z); this.N.push(nx, ny, nz); this.U.push(u || 0, w || 0); return this.P.length / 3 - 1; }
    t(a, b, c) { this.I.push(a, b, c); this.H.push(this.own ? 2 : this.grain); }
    q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
    get n() { return this.P.length / 3; }
    // move everything added since point `from`
    move(from, o) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ')), new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)), k = new THREE.Matrix3().getNormalMatrix(m), a = new THREE.Vector3(), P = this.P, N = this.N;
      for (let i = from * 3; i < P.length; i += 3) { a.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); P[i] = a.x; P[i + 1] = a.y; P[i + 2] = a.z; a.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(k).normalize(); N[i] = a.x; N[i + 1] = a.y; N[i + 2] = a.z; }
      return this;
    }
    // mirror everything added since `from`, left for right
    flip(from) { for (let i = from * 3; i < this.P.length; i += 3) { this.P[i] = -this.P[i]; this.N[i] = -this.N[i]; } const I = this.I; for (let i = 0; i < I.length; i += 3) if (I[i] >= from) { const a = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = a; } return this; }
    // bend everything added since `from`: fn(p) changes a point in place; the shading is worked out again
    bend(from, fn) { const P = this.P, p = [0, 0, 0]; for (let i = from * 3; i < P.length; i += 3) { p[0] = P[i]; p[1] = P[i + 1]; p[2] = P[i + 2]; fn(p); P[i] = p[0]; P[i + 1] = p[1]; P[i + 2] = p[2]; } return this.soft(from); }
    // smooth shading for everything added since `from` (points in the same place are shaded as one)
    soft(from, crease) {
      const P = this.P, N = this.N, I = this.I, map = new Map(), id = new Int32Array(this.n), acc = [];
      for (let i = from; i < this.n; i++) { const k = Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4); let j = map.get(k); if (j === undefined) { j = acc.length; map.set(k, j); acc.push([0, 0, 0]); } id[i] = j; }
      for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (a < from) continue; const A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], n = cross(sub([P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], A), sub([P[c * 3], P[c * 3 + 1], P[c * 3 + 2]], A)); for (const q of [a, b, c]) { const s = acc[id[q]]; s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; } }
      for (let i = from; i < this.n; i++) { const c = acc[id[i]], n = norm(c); if (abs(c[0]) + abs(c[1]) + abs(c[2]) < 1e-12) continue; if (crease && dot(n, [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]) < crease) continue; N[i * 3] = n[0]; N[i * 3 + 1] = n[1]; N[i * 3 + 2] = n[2]; }
      return this;
    }
  }
  S.G = () => new Shape();

  // which way each triangle faces decides how a pattern lies on it (0 to 5: +x -x +y -y +z -z); points shared by triangles that face different ways are split
  function finish(g) {
    const P = g.P, I = g.I, map = new Map(), pos = [], nor = [], uv = [], ax = [], idx = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2], A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], n = cross(sub([P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], A), sub([P[c * 3], P[c * 3 + 1], P[c * 3 + 2]], A));
      const x = abs(n[0]), y = abs(n[1]) * 1.02, z = abs(n[2]) * 1.01; if (x + y + z < 1e-12) continue;
      const how = g.H[t / 3], f = how === 2 ? 12 : (y >= x && y >= z ? (n[1] > 0 ? 2 : 3) : z >= x ? (n[2] > 0 ? 4 : 5) : (n[0] > 0 ? 0 : 1)) + how * 6;
      for (const q of [a, b, c]) {
        const k = q * 16 + f; let j = map.get(k);
        if (j === undefined) { j = ax.length; map.set(k, j); for (let e = 0; e < 3; e++) { const v = P[q * 3 + e]; pos.push(v); nor.push(g.N[q * 3 + e]); if (v < lo[e]) lo[e] = v; if (v > hi[e]) hi[e] = v; } uv.push(g.U[q * 2], g.U[q * 2 + 1]); ax.push(f); }
        idx.push(j);
      }
    }
    return { cf: 1, pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), ax: new Uint8Array(ax), idx: new Uint32Array(idx), lo, hi };
  }
  S.finish = finish;
  const made = new Map();
  S.part = (key, fn) => { const k = (S.hi ? 'h' : 'l') + key; let p = made.get(k); if (!p) { const g = new Shape(); fn(g); p = finish(g); made.set(k, p); } return p; };

  // where on a texture a point lies, for a face (the same rule as faceUV in index.html): fit = stretched once over the shape
  function flatUV(f, x, y, z, lo, hi, tile, out) {
    const fit = !tile, dx = hi[0] - lo[0] || 1, dy = hi[1] - lo[1] || 1, dz = hi[2] - lo[2] || 1;
    if (f === 0) { out[0] = fit ? (hi[2] - z) / dz : -z / tile; out[1] = fit ? (y - lo[1]) / dy : y / tile; } else if (f === 1) { out[0] = fit ? (z - lo[2]) / dz : z / tile; out[1] = fit ? (y - lo[1]) / dy : y / tile; }
    else if (f === 2) { out[0] = fit ? (x - lo[0]) / dx : x / tile; out[1] = fit ? (hi[2] - z) / dz : -z / tile; } else if (f === 3) { out[0] = fit ? (x - lo[0]) / dx : x / tile; out[1] = fit ? (z - lo[2]) / dz : z / tile; }
    else if (f === 4) { out[0] = fit ? (x - lo[0]) / dx : x / tile; out[1] = fit ? (y - lo[1]) / dy : y / tile; } else { out[0] = fit ? (hi[0] - x) / dx : -x / tile; out[1] = fit ? (y - lo[1]) / dy : y / tile; }
  }
  const _v = new THREE.Vector3(), _uv = [0, 0];
  S.bake = function (bk, p, m, nm, s, def, shift) {
    const base = bk.p.length / 3, plain = !def.draw, sx = s ? s.x : 1, sy = s ? s.y : 1, sz = s ? s.z : 1, tile = def.tile, lo = [p.lo[0] * sx, p.lo[1] * sy, p.lo[2] * sz], hi = [p.hi[0] * sx, p.hi[1] * sy, p.hi[2] * sz], o = tile ? shift || 0 : 0;
    for (let i = 0, n = p.ax.length; i < n; i++) {
      const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2]; _v.set(x, y, z).applyMatrix4(m); bk.p.push(_v.x, _v.y, _v.z);
      _v.set(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]).applyMatrix3(nm).normalize(); bk.n.push(_v.x, _v.y, _v.z);
      const f = p.ax[i];
      if (plain) bk.u.push(0, 0); else if (f === 12) bk.u.push(p.uv[i * 2], p.uv[i * 2 + 1]);
      else { flatUV(f % 6, x * sx, y * sy, z * sz, lo, hi, tile, _uv); if (f > 5) bk.u.push(_uv[1] + o, _uv[0] + o * .7); else bk.u.push(_uv[0] + o, _uv[1] + o * .7); }
    }
    for (let i = 0; i < p.idx.length; i++) bk.i.push(base + p.idx[i]);
  };

  // ---------- the pieces ----------
  // a box with softened edges. r how round, s how smoothly (0 square, 1 a small bevel shaded as if it were round, 2 and up truly round).
  // o.stand: it stands on something, so the bottom is square and not drawn. o.crown [x, y, z]: how far its sides swell out in the middle, o.cut: squares across, for that. o.even: its other sides are cut up as finely (it will be bent)
  function rbox(g, x0, y0, z0, x1, y1, z1, r, s, o) {
    o = o || {}; if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
    const lo = [x0, y0, z0], hi = [x1, y1, z1]; r = min(r, .49 * min(x1 - x0, y1 - y0, z1 - z0)); if (s > 2 && !(o.fine && S.hi)) s = 2; if (s > 1 && !S.hi) s = o.crown ? 1.01 : 1;
    const ins = [[r, r], [o.stand ? 0 : r, r], [r, r]];
    if (s <= 1) {
      if (s === 0 || r <= 0) ins.forEach((q) => { q[0] = q[1] = 0; });
      const F = [];
      for (let f = 0; f < 6; f++) {
        const a = f >> 1, up = !(f & 1), b = (a + 1) % 3, c = (a + 2) % 3, n = [0, 0, 0]; n[a] = up ? 1 : -1; const q = [];
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const p = [0, 0, 0]; p[a] = up ? hi[a] : lo[a]; p[b] = i ? hi[b] - ins[b][1] : lo[b] + ins[b][0]; p[c] = j ? hi[c] - ins[c][1] : lo[c] + ins[c][0]; q.push(f === 3 && o.stand ? -1 : g.v(p[0], p[1], p[2], n[0], n[1], n[2])); }
        F.push(q); if (f === 3 && o.stand) continue; if (o.skip && o.skip.indexOf(f) >= 0) continue; if (up) g.q(q[0], q[2], q[3], q[1]); else g.q(q[0], q[1], q[3], q[2]);
      }
      if (ins[0][0] <= 0) return g;
      const P = g.P, at = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], quad = (a, b, c, d, n) => { if (dot(cross(sub(at(b), at(a)), sub(at(c), at(a))), n) > 0) g.q(a, b, c, d); else g.q(a, d, c, b); };
      const pick = (f, k, hiK, m, hiM) => { const a = f >> 1, b = (a + 1) % 3; const i = k === b ? hiK : hiM, j = k === b ? hiM : hiK; return F[f][i * 2 + j]; };
      for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const fa = a * 2 + (i ? 0 : 1), fb = b * 2 + (j ? 0 : 1); if (o.stand && (fa === 3 || fb === 3)) continue; const n = [0, 0, 0]; n[a] = i ? 1 : -1; n[b] = j ? 1 : -1; quad(pick(fa, b, j, c, 0), pick(fa, b, j, c, 1), pick(fb, a, i, c, 1), pick(fb, a, i, c, 0), n); } }
      for (let i = 0; i < 8; i++) { const sx = i & 1, sy = (i >> 1) & 1, sz = (i >> 2) & 1; if (o.stand && !sy) continue; const a = pick(sx ? 0 : 1, 1, sy, 2, sz), b = pick(sy ? 2 : 3, 2, sz, 0, sx), c = pick(sz ? 4 : 5, 0, sx, 1, sy), n = [sx ? 1 : -1, sy ? 1 : -1, sz ? 1 : -1]; if (dot(cross(sub(at(b), at(a)), sub(at(c), at(a))), n) > 0) g.t(a, b, c); else g.t(a, c, b); }
      return g;
    }
    s = Math.floor(s); const from = g.n, cut = o.cut || (o.crown ? (S.hi ? 4 : 2) : 0), lines = (c) => [0, 1, 2].map((a) => { const l = lo[a], h = hi[a], A = []; if (ins[a][0]) for (let i = 0; i <= s; i++) A.push(l + r - r * Math.tan((1 - i / s) * PI / 4)); else A.push(l); const m = Array.isArray(c) ? c[a] : c; for (let i = 1; i < m; i++) A.push(lerp(l + ins[a][0], h - r, i / m)); for (let i = 0; i <= s; i++) A.push(h - r + r * Math.tan(i / s * PI / 4)); return A; }), LC = lines(cut), LP = lines(0);
    const cr = o.crown;
    for (let f = 0; f < 6; f++) {
      if (f === 3 && o.stand) continue; if (o.skip && o.skip.indexOf(f) >= 0) continue; const a = f >> 1, up = !(f & 1), b = (a + 1) % 3, c = (a + 2) % 3, L = !cr || o.even || (cr[a] && f !== 3) ? LC : LP, B = L[b], C = L[c], st = g.n;
      for (const pb of B) for (const pc of C) {
        const p = [0, 0, 0]; p[a] = up ? hi[a] : lo[a]; p[b] = pb; p[c] = pc; const q = p.map((v, e) => clamp(v, lo[e] + ins[e][0], hi[e] - r)), d = norm(sub(p, q)), w = [q[0] + d[0] * r, q[1] + d[1] * r, q[2] + d[2] * r];
        if (cr && cr[a]) { const u = (pb - (lo[b] + hi[b]) / 2) / ((hi[b] - lo[b]) / 2), v = (pc - (lo[c] + hi[c]) / 2) / ((hi[c] - lo[c]) / 2); w[a] += (up ? 1 : -1) * cr[a] * max(0, 1 - u * u) * max(0, 1 - v * v); }
        g.v(w[0], w[1], w[2], d[0], d[1], d[2]);
      }
      const nb = B.length, nc = C.length; for (let i = 0; i < nb - 1; i++) for (let j = 0; j < nc - 1; j++) { const A = st + i * nc + j, D = A + 1, E = A + nc, X = E + 1; if (up) g.q(A, E, X, D); else g.q(A, D, X, E); }
    }
    if (cr) g.soft(from); return g;
  }
  // turned on a lathe: prof is [radius, height] from the bottom up (a third value of 1 makes a sharp edge there). o: x, z where; sx, sz squash; own: the pattern runs round it once
  function turn(g, prof, seg, o) {
    o = o || {}; if (!S.hi) seg = max(5, Math.round(seg * .6)); const x0 = o.x || 0, y0 = o.y || 0, z0 = o.z || 0, ax = o.sx || 1, az = o.sz || 1, was = g.own; if (o.own) g.own = true;
    let len = 0; const at = prof.map((p, i) => (len += i ? Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]) : 0)), runs = []; let run = [0];
    for (let i = 1; i < prof.length; i++) { run.push(i); if (prof[i][2] && i < prof.length - 1) { runs.push(run); run = [i]; } } runs.push(run);
    for (const R of runs) {
      const n = R.length, st = g.n, nn = R.map((i, k) => { let dr = 0, dy = 0; if (k > 0) { const a = prof[R[k - 1]], b = prof[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; dr += (b[0] - a[0]) / l; dy += (b[1] - a[1]) / l; } if (k < n - 1) { const a = prof[i], b = prof[R[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; dr += (b[0] - a[0]) / l; dy += (b[1] - a[1]) / l; } const l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
      for (let i = 0; i <= seg; i++) { const t = PI + (i / seg) * TAU, s = sin(t), c = cos(t); R.forEach((k, j) => { const r = prof[k][0], nx = nn[j][0] * s / ax, nz = nn[j][0] * c / az, ny = nn[j][1], l = Math.hypot(nx, ny, nz) || 1; g.v(x0 + r * s * ax, y0 + prof[k][1], z0 + r * c * az, nx / l, ny / l, nz / l, i / seg, at[k] / (len || 1)); }); }
      for (let i = 0; i < seg; i++) for (let j = 0; j < n - 1; j++) { const a = st + i * n + j, b = a + n; if (prof[R[j]][0] > 1e-6) g.t(a, b, b + 1); if (prof[R[j + 1]][0] > 1e-6) g.t(a, b + 1, a + 1); }
    }
    g.own = was; return g;
  }
  // a smooth line through some points
  function curve(pts, n, closed) {
    const N = pts.length, at = (i) => pts[closed ? (i + N) % N : clamp(i, 0, N - 1)], out = [], m = closed ? N : N - 1; if (!S.hi) n = max(1, Math.round(n * .6));
    for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const t = k / n, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); out.push([0, 1, 2].map((e) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); }
    if (!closed) out.push(at(N - 1).slice()); return out;
  }
  // a section ([across, up, normal across, normal up] ...) carried along a path. o.side: which way "across" points; o.size(t): how big it is along the way; o.closed; o.caps
  function sweep(g, path, sec, o) {
    o = o || {}; const N = path.length, n = sec.length, st = g.n; let A = o.side ? norm(o.side) : null;
    for (let i = 0; i < N; i++) {
      const p = path[i], a = path[o.closed ? (i + N - 1) % N : max(0, i - 1)], b = path[o.closed ? (i + 1) % N : min(N - 1, i + 1)], T = norm(sub(b, a));
      if (!A) { A = abs(T[1]) < .9 ? cross([0, 1, 0], T) : cross([0, 0, 1], T); A = norm(A); } let k = o.side && !o.roll ? norm(o.side) : A; const d = dot(k, T); k = norm([k[0] - T[0] * d, k[1] - T[1] * d, k[2] - T[2] * d]); A = k; const B = cross(T, k), z = o.size ? o.size(i / (N - 1)) : [1, 1];
      for (const q of sec) g.v(p[0] + k[0] * q[0] * z[0] + B[0] * q[1] * z[1], p[1] + k[1] * q[0] * z[0] + B[1] * q[1] * z[1], p[2] + k[2] * q[0] * z[0] + B[2] * q[1] * z[1], k[0] * q[2] + B[0] * q[3], k[1] * q[2] + B[1] * q[3], k[2] * q[2] + B[2] * q[3]);
    }
    for (let i = 0; i < (o.closed ? N : N - 1); i++) for (let j = 0; j < n; j++) { const a = st + i * n + j, b = st + i * n + (j + 1) % n, c = st + ((i + 1) % N) * n + (j + 1) % n, d = st + ((i + 1) % N) * n + j; g.q(a, b, c, d); }
    if (!o.closed && o.caps !== 0) for (const e of [0, N - 1]) { const T = norm(sub(path[e ? N - 1 : 1], path[e ? N - 2 : 0])), k = e ? 1 : -1, c = []; for (let j = 0; j < n; j++) { const q = (st + e * n + j) * 3; c.push(g.v(g.P[q], g.P[q + 1], g.P[q + 2], T[0] * k, T[1] * k, T[2] * k)); } for (let j = 1; j < n - 1; j++) if (e) g.t(c[0], c[j], c[j + 1]); else g.t(c[0], c[j + 1], c[j]); }
    return g;
  }
  const ringSec = (r, n) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU; return [cos(t) * r, sin(t) * r, cos(t), sin(t)]; });
  const barSec = (w, d, b) => { w /= 2; d /= 2; b = min(b, w * .8, d * .8); return [[w, -d + b, 1, 0], [w, d - b, 1, 0], [w - b, d, 0, 1], [-w + b, d, 0, 1], [-w, d - b, -1, 0], [-w, -d + b, -1, 0], [-w + b, -d, 0, -1], [w - b, -d, 0, -1]]; };
  const tube = (g, path, r, seg, o) => sweep(g, path, ringSec(r, S.hi ? seg || 8 : max(4, Math.round((seg || 8) * .6))), o);
  const beam = (g, path, w, d, b, o) => sweep(g, path, barSec(w, d, b), Object.assign({ side: [1, 0, 0] }, o));
  // a flat shape cut from a board: outline [[u, v] ...] anticlockwise, laid out from o along the unit vectors u and v, t thick along w = u x v, edges softened by b (front) and b2 (back)
  function slab(g, outline, fr, t, b, b2) {
    const O = fr.o, U = fr.u, V = fr.v, W = cross(U, V), n = outline.length, pt = (p, h) => [0, 1, 2].map((e) => O[e] + U[e] * p[0] + V[e] * p[1] + W[e] * h), dir = (p) => [0, 1, 2].map((e) => U[e] * p[0] + V[e] * p[1]);
    const edge = outline.map((p, i) => { const q = outline[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
    const cor = outline.map((p, i) => { const a = edge[(i + n - 1) % n], c = edge[i], d = a[0] * c[0] + a[1] * c[1], m = [a[0] + c[0], a[1] + c[1]], l = Math.hypot(m[0], m[1]) || 1, k = 1 / max(.35, Math.sqrt((1 + d) / 2)); return { soft: d > .8, m: [m[0] / l, m[1] / l], k }; });
    b = b || 0; b2 = b2 || 0; const inset = (i, d) => [outline[i][0] - cor[i].m[0] * cor[i].k * d, outline[i][1] - cor[i].m[1] * cor[i].k * d];
    const tris = THREE.ShapeUtils.triangulateShape(outline.map((p) => new THREE.Vector2(p[0], p[1])), []);
    const face = (h, d, up) => { const q = outline.map((p, i) => { const a = pt(inset(i, d), h); return g.v(a[0], a[1], a[2], W[0] * up, W[1] * up, W[2] * up); }); for (const [a, c, e] of tris) if (up > 0) g.t(q[a], q[c], q[e]); else g.t(q[a], q[e], q[c]); return q; };
    const top = face(t, b, 1), bot = fr.open ? null : face(0, b2, -1);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ni = dir(cor[i].soft ? cor[i].m : edge[i]), nj = dir(cor[j].soft ? cor[j].m : edge[i]), A = pt(outline[i], b2), B = pt(outline[j], b2), C = pt(outline[j], t - b), D = pt(outline[i], t - b);
      const a = g.v(...A, ...ni), c = g.v(...B, ...nj), d = g.v(...C, ...nj), e = g.v(...D, ...ni); g.q(a, c, d, e); if (b) g.q(e, d, top[j], top[i]); if (b2 && bot) g.q(bot[i], bot[j], c, a);
    }
    return g;
  }
  const front = (z, x, y) => ({ o: [x || 0, y || 0, z || 0], u: [1, 0, 0], v: [0, 1, 0] });                       // a board standing up, facing +z
  const lying = (y, x, z) => ({ o: [x || 0, y || 0, z || 0], u: [1, 0, 0], v: [0, 0, -1] });                      // a board lying flat (v runs toward -z)
  const roundRect = (x0, y0, x1, y1, r, n) => { const o = []; n = S.hi ? n || 4 : 2; const R = Array.isArray(r) ? r : [r, r, r, r]; [[x1, y0, -PI / 2, R[1]], [x1, y1, 0, R[2]], [x0, y1, PI / 2, R[3]], [x0, y0, PI, R[0]]].forEach(([x, y, a, q]) => { if (q <= 0) { o.push([x, y]); return; } const cx = x === x1 ? x - q : x + q, cy = y === y1 ? y - q : y + q; for (let i = 0; i <= n; i++) o.push([cx + cos(a + i / n * PI / 2) * q, cy + sin(a + i / n * PI / 2) * q]); }); return o; };
  // a board whose top edge is a curve: from (x0, y0) along the bottom, up to the top line f(x), n steps across
  const arched = (x0, x1, y0, f, n) => { const o = [[x0, y0], [x1, y0]]; n = S.hi ? n : max(4, n >> 1); for (let i = n; i >= 0; i--) { const x = lerp(x0, x1, i / n); o.push([x, f(x)]); } return o; };
  // a scatter cushion or a pillow, plump in the middle and pinched at the corners: w across, h up, t thick, in the plane facing +z
  function pillow(g, w, h, t, o) {
    o = o || {}; const n = S.hi ? o.n || 9 : 5, st = g.n, ex = o.e || 2.4;
    for (const s of [1, -1]) { const b = g.n; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = sin((i / n - .5) * PI), v = sin((j / n - .5) * PI), k = Math.pow(max(0, 1 - Math.pow(abs(u), ex)) * max(0, 1 - Math.pow(abs(v), ex)), .42), pin = 1 - .07 * (1 - abs(u * u - v * v)) * max(abs(u), abs(v)) * (1 - abs(u) * abs(v)); g.v(u * w / 2 * pin, v * h / 2 * pin, s * (t / 2) * k, 0, 0, s); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = b + i * (n + 1) + j, c = a + n + 1; if (s > 0) g.q(a, c, c + 1, a + 1); else g.q(a, a + 1, c + 1, c); } }
    return g.soft(st);
  }
  // one leaf: from p along d, w wide, bending toward the ground by droop. c, s: which bit of the leaf texture it takes its green from
  function leaf(g, p, d, len, w, droop, rnd, o) {
    o = o || {}; d = norm(d); let sd = cross(d, [0, 1, 0]); if (Math.hypot(sd[0], sd[1], sd[2]) < .05) sd = [1, 0, 0]; sd = norm(sd); if (o.twist) { const up = cross(sd, d), c = cos(o.twist), s = sin(o.twist); sd = norm([sd[0] * c + up[0] * s, sd[1] * c + up[1] * s, sd[2] * c + up[2] * s]); }
    const W = o.shape || [.12, .95, .8, 0], n = W.length, was = g.own, cu = rnd(), cv = rnd(), st = g.n; g.own = true;
    W.forEach((k, i) => { const t = i / (n - 1), q = [p[0] + d[0] * len * t, p[1] + d[1] * len * t - droop * t * t * len, p[2] + d[2] * len * t], u = cu + t * .1; for (const e of k ? [-1, 1] : [0]) g.v(q[0] + sd[0] * e * k * w / 2, q[1] + sd[1] * e * k * w / 2 + (k ? .12 * w * k : 0), q[2] + sd[2] * e * k * w / 2, 0, 1, 0, u, cv + e * .03); });
    for (let i = 0; i < n - 1; i++) { const a = st + i * 2; if (W[i + 1]) g.q(a, a + 1, a + 3, a + 2); else g.t(a, a + 1, a + 2); } g.own = was; return g;
  }
  Object.assign(S, { rbox, turn, curve, sweep, tube, beam, slab, front, lying, roundRect, arched, pillow, leaf, rand, ringSec, barSec });
  // a cylinder with soft rims (in place of three.js's plain one: the same size, and patterns lie on it the same way)
  S.drum = (r1, r2, h, seg) => S.part(['drum', r1, r2, h, seg].join(), (g) => {
    const b = min(.012, h * .22, max(r1, r2) * .3), H = h / 2, n = S.hi ? max(seg, r1 > .1 ? 24 : 12) : seg, st = [[r2, -H + b], [r1, H - b]]; g.own = true;
    const side = [[r2 - b, -H], [r2 - b * .3, -H + b * .3], ...st, [r1 - b * .3, H - b * .3], [max(0, r1 - b), H]].map((p) => [max(0, p[0]), p[1]]), was = S.hi; S.hi = true; turn(g, side, n, {}); S.hi = was;
    for (let i = 0; i < g.n; i++) g.U[i * 2 + 1] = clamp((g.P[i * 3 + 1] + H) / h, 0, 1);
    for (const [y, r, u] of [[H, max(0, r1 - b), 1], [-H, max(0, r2 - b), -1]]) { if (r <= 0) continue; const c = g.v(0, y, 0, 0, u, 0, .5, .5), q = g.n; for (let i = 0; i <= n; i++) { const t = i / n * TAU; g.v(sin(t) * r, y, cos(t) * r, 0, u, 0, cos(t) * .5 + .5, sin(t) * .5 * u + .5); } for (let i = 0; i < n; i++) if (u > 0) g.t(c, q + i, q + i + 1); else g.t(c, q + i + 1, q + i); }
  });
  // ---------- furniture ----------
  // A leg h tall in a w x w square, its middle at (x, z). kind: turned (old rooms), taper (plain wood), post (square) or tube (metal)
  function leg(g, kind, x, z, h, w, y0) {
    y0 = y0 || 0; g.grain = 1;
    if (kind === 'tube') turn(g, [[0, 0], [w * .5, 0, 1], [w * .5, .012, 1], [w * .4, .016], [w * .4, h, 1], [0, h]], 10, { x, z, y: y0 });
    else if (kind === 'turned' && h > .2) {
      // (a thin leg, a chair's, is turned with fewer rings, and so is every leg on Fast)
      const thin = w < .056 || !S.hi;
      const b = min(.15, h * .25), H = h - b, k = w / 2; rbox(g, x - k, y0 + H, z - k, x + k, y0 + h, z + k, .004, 1);
      if (thin) turn(g, [[k * .62, 0], [k * .8, H * .03], [k * .5, H * .09], [k * .6, H * .4], [k * .97, H * .74], [k * .55, H * .87], [k * .92, H * .92], [k * .85, H]], 7, { x, z, y: y0 });
      else turn(g, [[0, 0], [k * .62, 0, 1], [k * .8, H * .02], [k * .8, H * .055], [k * .5, H * .085], [k * .44, H * .12], [k * .6, H * .4], [k * .92, H * .68], [k * .97, H * .76], [k * .7, H * .85], [k * .5, H * .885], [k * .92, H * .905], [k * .92, H * .93], [k * .55, H * .955], [k * .85, H * .985], [k * .85, H]], 9, { x, z, y: y0 });
    } else if (kind === 'turned') turn(g, [[0, 0], [w * .3, 0, 1], [w * .52, h * .3], [w * .52, h * .6], [w * .34, h * .85], [w * .5, h]], 8, { x, z, y: y0 });
    else beam(g, [[x, y0, z], [x, y0 + h, z]], w, w, w * .12, { size: kind === 'taper' ? (t) => [lerp(.62, 1, t), lerp(.62, 1, t)] : null });
    g.grain = 0; return g;
  }
  S.leg = leg;
  const four = (w, d, l, i) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (w / 2 - i - l / 2), b * (d / 2 - i - l / 2)]);
  S.legs = (kind, w, d, h, l, i) => S.part(['legs', kind, w, d, h, l, i].join(), (g) => { for (const [x, z] of four(w, d, l, i)) leg(g, kind, x, z, h, l); });
  // a table: a top with a softened edge (and, in the old rooms, a moulding under it) on four legs
  S.table = (kind, w, d, h, th, l, i, apron) => ({
    top: S.part(['ttop', kind, w, d, h, th].join(), (g) => { const r = min(.014, th * .4); rbox(g, -w / 2, h - th, -d / 2, w / 2, h, d / 2, r, 2); }),
    leg: S.part(['tleg', kind, w, d, h, th, l, i, apron ? 1 : 0].join(), (g) => {
      const T = h - th; for (const [x, z] of four(w, d, l, i)) leg(g, kind, x, z, T, l);
      const a = kind !== 'tube' || apron, e = i + l * .5, ah = min(.1, T * .16); if (a) for (const s of [-1, 1]) { rbox(g, -w / 2 + e, T - ah, s * (d / 2 - e) - .011, w / 2 - e, T, s * (d / 2 - e) + .011, .003, 1); g.grain = 0; rbox(g, s * (w / 2 - e) - .011, T - ah, -d / 2 + e, s * (w / 2 - e) + .011, T, d / 2 - e, .003, 1); }
      if (kind === 'tube' && S.hi && w > .9) for (const s of [-1, 1]) tube(g, [[-w / 2 + e, T - .03, s * (d / 2 - e)], [w / 2 - e, T - .03, s * (d / 2 - e)]], l * .28, 6);
    }),
  });
  // a round table on one leg: turned wood with four curved feet, or a metal column on a heavy base
  S.round = (kind, r, h) => ({
    top: S.part(['rtop', r, h].join(), (g) => turn(g, [[0, h - .04], [r - .03, h - .04], [r - .006, h - .034], [r, h - .022], [r, h - .012], [r - .008, h - .002], [r - .022, h], [0, h]], 36)),
    leg: S.part(['rleg', kind, r, h].join(), (g) => {
      const H = h - .04; g.grain = 1;
      if (kind === 'tube') { turn(g, [[0, 0], [.3, 0, 1], [.3, .012], [.27, .026], [.12, .045], [.06, .075], [.05, .12], [.05, H - .06], [.06, H - .04], [.14, H - .012], [.15, H, 1], [0, H]], 24); return; }
      turn(g, [[0, .1], [.05, .1, 1], [.055, .13], [.075, .17], [.08, .22], [.055, .28], [.042, .31], [.06, .33], [.045, .36], [.05, H * .62], [.07, H * .78], [.05, H * .86], [.045, H * .89], [.075, H * .92], [.05, H * .95], [.13, H * .985], [.14, H, 1], [0, H]], 16);
      for (let k = 0; k < 4; k++) { const st = g.n; beam(g, curve([[0, .2, .05], [0, .19, .12], [0, .09, .2], [0, .025, .27], [0, .02, .3]], 4), .035, .04, .008, { size: (t) => [lerp(1, .8, t), lerp(1.3, .7, t)] }); g.move(st, { ry: PI / 4 + k * PI / 2 }); }
    }),
  });
  // a cloth to the floor over a round table: it falls in folds that deepen toward the hem
  S.cloth = (r, h, folds) => ({
    side: S.part(['cloth', r, h, folds].join(), (g) => { const n = S.hi ? folds * 8 : folds * 4, m = S.hi ? 7 : 4, st = g.n; g.own = true; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n * TAU + PI, k = j / m, y = k * (h - .012), q = 1 - k, R = r + .04 + .08 * q + .028 * Math.pow(q, .8) * cos(i / n * folds * TAU + PI) - .02 * smooth(.9, 1, k); g.v(sin(t) * R, y, cos(t) * R, 0, 0, 0, i / n, k); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = st + i * (m + 1) + j, b = a + m + 1; g.q(a, b, b + 1, a + 1); } g.soft(st); }),
    top: S.part(['clothtop', r, h].join(), (g) => turn(g, [[r + .024, h - .014], [r + .016, h - .005], [r - .01, h], [0, h]], 36)),
  });
  // ---- chairs. s: half the width, hs: the seat's height, top: how high the back reaches
  // kind: turned or taper (a wooden frame), tube (a bent steel frame with a ply seat and back). soft: an upholstered seat and back, else shaped wood
  S.chair = (kind, soft, s, hs, top) => {
    const key = [kind, soft, s, hs, top].join(), k = s / .21, metal = kind === 'tube';
    return {
      frame: S.part('chf' + key, (g) => {
        if (metal) {
          const r = .0125 * k, z0 = -s + .032 * k, z1 = s - .04 * k, x = s - .02 * k; for (const e of [-1, 1]) { tube(g, [[e * x, 0, z1], [e * x, hs - .07, z1], [e * x, hs - .034, z1 - .012], [e * x, hs - .02, z1 - .045], [e * x, hs - .02, z0]], r, 7); for (const z of [z0, z1]) turn(g, [[0, 0], [r * 1.3, 0, 1], [r * 1.3, .02, 1], [r, .022]], 8, { x: e * x, z }); }
          tube(g, curve([[-x, 0, z0], [-x, hs * .6, z0], [-x, hs + .2 * k, z0 - .008], [-x + .004, top - .09 * k, z0 - .02], [-x + .05 * k, top - .012, z0 - .024], [x - .05 * k, top - .012, z0 - .024], [x - .004, top - .09 * k, z0 - .02], [x, hs + .2 * k, z0 - .008], [x, hs * .6, z0], [x, 0, z0]], 2), r, 7);
          return;
        }
        const l = .042 * k, fx = s - .026 * k, bz = -s + .034 * k; for (const e of [-1, 1]) { leg(g, kind, e * fx, s - .03 * k, hs - .02, l); g.grain = 1; beam(g, curve([[e * fx, 0, bz + .004], [e * fx, hs * .55, bz + .012], [e * fx, hs, bz + .006], [e * fx, hs + .25 * k, bz - .01], [e * (fx - .002), top - .02 * k, bz - .032 * k]], 2), l * .8, l * .9, .005, { size: (t) => { const q = .72 + .28 * sin(clamp(t * 1.15, 0, 1) * PI); return [q, q]; } }); }
        g.grain = 0; const a = hs - .085 * k, b = hs - .015; rbox(g, -fx, a, s - .045 * k, fx, b, s - .02 * k, .004, 1); rbox(g, -fx, a, bz - .008, fx, b, bz + .014, .004, 1); for (const e of [-1, 1]) rbox(g, e * fx - .01, a, bz, e * fx + .01, b, s - .04 * k, .004, 1);
        if (S.hi) { for (const e of [-1, 1]) tube(g, [[e * fx, hs * .32, bz + .01], [e * fx, hs * .32, s - .03 * k]], .008 * k, 6); tube(g, [[-fx, hs * .32, 0], [fx, hs * .32, 0]], .008 * k, 6); }
        // the crest rail, a little higher in the middle
        const Z = bz - .03 * k; slab(g, arched(-s - .004, s + .004, top - .085 * k, (x) => { const u = abs(x) / s; return top - .012 * k + .022 * k * cos(u * PI * .5) - .018 * k * smooth(.86, 1, u); }, 12), front(Z - .014), .03 * k, .006, .006);
        if (!soft) { // a panelled wooden back: a plain board with a shaped splat standing out of it
          const y0 = hs + .02, y1 = top - .07 * k; rbox(g, -fx, y0 + .0, bz - .012, fx, y0 + .045 * k, bz + .012, .004, 1); g.grain = 1; const st = g.n; rbox(g, -fx + .01, y0 + .03 * k, -.008, fx - .01, y1, .004, .003, 1);
          const w = (t) => .055 + .035 * sin(t * PI * 2.2 + .4) + .012 * t, R = [], L = [], N = S.hi ? 14 : 6; for (let i = 0; i <= N; i++) { const t = i / N, y = lerp(y0 + .035 * k, y1, t); R.push([w(t) * k, y]); L.unshift([-w(t) * k, y]); } slab(g, R.concat(L), front(.003), .009, .003);
          for (const e of [-1, 1]) for (const q of [.125, .165]) rbox(g, e * q * k - .008, y0 + .035 * k, .002, e * q * k + .008, y1, .01, .003, 1); g.bend(st, (p) => { p[2] += lerp(bz + .002, Z, clamp((p[1] - y0) / (y1 - y0), 0, 1)); }).soft(st, .8); g.grain = 0;
        }
      }),
      seat: S.part('chs' + key, (g) => {
        if (soft) { rbox(g, -s + .004, hs - .02, -s + .036 * k, s - .004, hs + .022, s - .006, .02, 3, { crown: [0, .02, .004] }); const y0 = hs + .05 * k, y1 = top - .07 * k, st = g.n; if (!metal) { rbox(g, -s + .022 * k, y0 - .03 * k, -.02, s - .022 * k, y1, .018, .016, 3, { crown: [0, 0, .014] }); g.bend(st, (p) => { p[2] += lerp(-s + .034 * k, -s + .008 * k, clamp((p[1] - y0) / (y1 - y0), 0, 1)); }); } }
        else { rbox(g, -s, hs - .022, -s + .02, s, hs + .02, s + .002, .014, 3, { crown: [0, metal ? -.004 : -.007, 0] }); }
        if (metal) { const st = g.n; slab(g, roundRect(-s + .004, hs + (soft ? .03 : .045), s - .004, top - .004, .04 * k, 4), front(0), soft ? .03 : .014, soft ? .012 : .005, .004); g.bend(st, (p) => { const u = p[0] / s; p[2] += -s + .03 * k - .018 * k * (1 - u * u) - .02 * clamp((p[1] - hs) / (top - hs), 0, 1); }).soft(st, .75); }
      }),
    };
  };
  // a school chair: one moulded shell, seat and back in a single curve, on two bent steel hoops
  S.shell = () => ({
    seat: S.part('shell', (g) => {
      // rows of points along the curve, closest together at the two ends where the outline rounds off
      const C = curve([[0, .405, .205], [0, .432, .188], [0, .438, .12], [0, .428, .02], [0, .43, -.08], [0, .45, -.142], [0, .5, -.17], [0, .6, -.178], [0, .72, -.187], [0, .785, -.198]], 4), D = [0]; for (let i = 1; i < C.length; i++) D.push(D[i - 1] + Math.hypot(C[i][1] - C[i - 1][1], C[i][2] - C[i - 1][2]));
      const T = S.hi ? [0, .01, .03, .065, .12, .21, .32, .38, .42, .46, .5, .55, .64, .76, .86, .92, .955, .98, .993, 1] : [0, .04, .12, .3, .4, .48, .6, .85, .95, 1], total = D[D.length - 1], n = T.length, m = S.hi ? 8 : 4, th = .007;
      const L = T.map((t) => { let i = 1; while (i < D.length - 1 && D[i] < t * total) i++; const k = clamp((t * total - D[i - 1]) / (D[i] - D[i - 1]), 0, 1); return [0, lerp(C[i - 1][1], C[i][1], k), lerp(C[i - 1][2], C[i][2], k)]; });
      const w = (t) => .19 * Math.pow(max(.0001, 1 - Math.pow(max(0, abs(t - .5) * 2 - .74) / .27, 2.4)), .5) - .012 * smooth(.42, .5, t) * (1 - smooth(.56, .68, t)) + .002;
      for (const side of [1, -1]) { const st = g.n; for (let i = 0; i < n; i++) { const a = L[max(0, i - 1)], b = L[min(n - 1, i + 1)], Q = norm(sub(b, a)), up = [0, -Q[2], Q[1]], t = T[i], W = w(t), dish = i < n * .5 ? .012 : .02; for (let j = 0; j <= m; j++) { const u = sin((j / m - .5) * PI), q = dish * u * u * (W / .19), e = th * side * Math.pow(max(0, 1 - Math.pow(abs(u), 6)), .5) * (i && i < n - 1 ? 1 : .2) + q; g.v(u * W, L[i][1] + up[1] * e, L[i][2] + up[2] * e, 0, 0, 0); } } for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = st + i * (m + 1) + j, b = a + m + 1; if (side > 0) g.q(a, a + 1, b + 1, b); else g.q(a, b, b + 1, a + 1); } }
      g.soft(0);
    }),
    frame: S.part('shellleg', (g) => { for (const e of [-1, 1]) { const x = e * .165, r = .0115; tube(g, curve([[e * .178, 0, .172], [e * .17, .22, .16], [x, .39, .148], [x, .418, .11], [x, .418, -.08], [x, .4, -.13], [e * .172, .22, -.16], [e * .18, 0, -.175]], 2), r, 6); for (const z of [.172, -.175]) turn(g, [[0, 0], [.016, 0, 1], [.016, .02], [.0115, .03]], 8, { x: e * .178, z }); } for (const z of [.1, -.07]) tube(g, [[-.165, .415, z], [.165, .415, z]], .009, 6); }),
  });
  // a stool: a round padded or wooden seat on a column with a foot ring and a flared base
  S.stool = (h, wood) => ({
    seat: S.part(['stseat', h, wood].join(), (g) => turn(g, wood ? [[0, h - .045], [.165, h - .045], [.183, h - .036], [.19, h - .02], [.186, h - .006], [.17, h], [.1, h - .006], [0, h - .009]] : [[0, h - .06], [.18, h - .06], [.19, h - .045], [.192, h - .02], [.175, h + .002], [.12, h + .012], [0, h + .016]], 28)),
    leg: S.part(['stleg', h, wood].join(), (g) => {
      const H = h - .045; if (wood) { for (let k = 0; k < 4; k++) { const t = PI / 4 + k * PI / 2; g.grain = 1; beam(g, [[cos(t) * .175, 0, sin(t) * .175], [cos(t) * .11, H, sin(t) * .11]], .03, .03, .006, { size: (q) => [lerp(.7, 1, q), lerp(.7, 1, q)] }); } g.grain = 0; tube(g, curve(Array.from({ length: 12 }, (_, i) => [cos(i / 12 * TAU) * .148, h * .3, sin(i / 12 * TAU) * .148]), 1, true), .009, 6, { closed: true }); return; }
      turn(g, [[0, 0], [.17, 0, 1], [.17, .01], [.14, .022], [.05, .036], [.026, .07], [.024, H - .04], [.045, H - .016], [.09, H], [0, H]], 20); if (h > .55) { tube(g, curve(Array.from({ length: 14 }, (_, i) => [cos(i / 14 * TAU) * .125, h * .32, sin(i / 14 * TAU) * .125]), 1, true), .009, 6, { closed: true }); for (let k = 0; k < 3; k++) { const t = k / 3 * TAU; tube(g, [[0, h * .32, 0], [cos(t) * .125, h * .32, sin(t) * .125]], .007, 5); } }
    }),
  });
  // a swivel chair: a contoured seat, a curved back on a spine, armrests, a gas column and five castors
  S.swivel = () => ({
    seat: S.part('swseat', (g) => { let st = g.n; rbox(g, -.235, .44, -.225, .235, .515, .24, .035, 3, { crown: [0, .012, .004], even: 1 }); g.bend(st, (p) => { p[1] -= .03 * smooth(.1, .24, p[2]); const u = p[0] / .235; p[1] += .012 * u * u; }); st = g.n; rbox(g, -.215, .56, -.03, .215, .965, .03, .028, 3, { crown: [0, 0, .012], even: 1 }); g.bend(st, (p) => { const u = p[0] / .215, t = (p[1] - .56) / .4; p[2] += -.245 + .03 * u * u + .022 * sin(t * PI) - .02 * t; p[0] *= 1 - .12 * smooth(.75, 1, t) - .06 * smooth(.2, 0, t); }); }),
    frame: S.part('swframe', (g) => {
      turn(g, [[0, .06], [.045, .06], [.045, .1], [.03, .11, 1], [.03, .24, 1], [.018, .245], [.018, .4, 1], [.1, .425], [.11, .445], [0, .445]], 10); for (let k = 0; k < 5; k++) { const st = g.n; beam(g, [[0, .085, .02], [0, .075, .15], [0, .058, .275]], .04, .032, .008, { size: (t) => [lerp(1, .6, t), lerp(1, .6, t)] }); g.move(st, { ry: k / 5 * TAU }); }
      beam(g, curve([[0, .44, -.12], [0, .45, -.24], [0, .54, -.285], [0, .72, -.28]], 2), .05, .016, .005); for (const e of [-1, 1]) { tube(g, curve([[e * .15, .45, -.02], [e * .262, .47, -.02], [e * .276, .56, -.02], [e * .27, .655, -.02]], 2), .012, 6); rbox(g, e * .27 - .026, .655, -.13, e * .27 + .026, .682, .12, .01, 1); }
    }),
    wheels: S.part('swwheels', (g) => { for (let k = 0; k < 5; k++) { const t = k / 5 * TAU, st = g.n; turn(g, [[0, -.022], [.022, -.022], [.028, -.014], [.028, .014], [.022, .022], [0, .022]], 9); g.move(st, { rz: PI / 2 }); g.move(st, { x: sin(t) * .275, y: .028, z: cos(t) * .275 }); } }),
  });
  // ---- a sofa or an armchair, w wide (0.9 deep, 1 m tall). roll: rounded arms and back that roll outward (old rooms and leather), else plain square ones
  S.sofa = (w, roll, kind) => {
    const key = [w, roll, kind].join(), n = max(1, Math.round((w - .4) / .85)), cw = (w - .4) / n;
    return {
      body: S.part('sofa' + key, (g) => {
        const b = .115; rbox(g, -w / 2 + .03, b, -.42, w / 2 - .03, .395, .425, .025, 3, { crown: [0, 0, .006] });
        if (roll) {
          // the back: up, over and rolled behind; the arms the same, with a round front
          const sec = (r, h, th) => { const o = [], m = S.hi ? 10 : 6; o.push([th / 2, 0]); for (let i = 0; i <= m; i++) { const t = lerp(-.55, PI + .5, i / m); o.push([cos(t) * r - r * .25, h + sin(t) * r]); } o.push([-th / 2, 0]); return o; };
          const ex = (o) => o.map((p, i) => { const a = o[(i + o.length - 1) % o.length], c = o[(i + 1) % o.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [p[0], p[1], (c[1] - a[1]) / l, -(c[0] - a[0]) / l]; });
          const run = (L, r, h, th, e) => { const N = S.hi ? 4 : 2, P = []; for (let i = 0; i <= N; i++) P.push(-L / 2 + e * (1 - cos(i / N * PI / 2))); for (let i = N; i >= 0; i--) P.push(L / 2 - e * (1 - cos(i / N * PI / 2))); return [P, (i) => { const q = i <= N ? i / N : (2 * N + 1 - i) / N; return lerp(.72, 1, sin(q * PI / 2)); }, ex(sec(r, h, th)), h]; };
          const put = (q, place) => { const [P, k, s, h] = q, st = g.n, m = s.length; P.forEach((z, i) => s.forEach((c) => { const f = k(i), a = place(c[0] * f, h + (c[1] - h) * f, z); g.v(a[0], a[1], a[2], 0, 0, 0); })); for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < m; j++) { const a = st + i * m + j, d = st + i * m + (j + 1) % m; g.q(a, d, d + m, a + m); } for (const i of [0, P.length - 1]) { const c = [0, 0, 0]; for (let j = 0; j < m; j++) for (let e = 0; e < 3; e++) c[e] += g.P[(st + i * m + j) * 3 + e] / m; const o = g.v(c[0], c[1], c[2], 0, 0, 0); for (let j = 0; j < m; j++) { const a = st + i * m + j, d = st + i * m + (j + 1) % m; if (i) g.t(o, a, d); else g.t(o, d, a); } } g.soft(st); };
          const flip = (st) => { for (let i = 0; i < g.I.length; i += 3) if (g.I[i] >= st) { const x = g.I[i + 1]; g.I[i + 1] = g.I[i + 2]; g.I[i + 2] = x; } g.soft(st); };
          let st = g.n; put(run(w - .06, .075, .8, .13, .03), (a, y, z) => [z, y + .125, -.345 + a - .03 * smooth(.3, 1, y)]); flip(st); { const c = [0, .6, -.34], q = g.P, N = g.N; let s = 0; for (let i = st; i < g.n; i++) s += (q[i * 3 + 1] - c[1]) * N[i * 3 + 1] + (q[i * 3 + 2] - c[2]) * N[i * 3 + 2]; if (s < 0) flip(st); }
          for (const e of [-1, 1]) { st = g.n; put(run(.86, .095, .455, .14, .035), (a, y, z) => [e * (w / 2 - .105 - a), y + .125, z + .005]); let s = 0; for (let i = st; i < g.n; i++) s += (g.P[i * 3] - e * (w / 2 - .1)) * g.N[i * 3] + (g.P[i * 3 + 1] - .5) * g.N[i * 3 + 1]; if (s < 0) flip(st); }
        } else {
          rbox(g, -w / 2 + .01, b, -.45, w / 2 - .01, 1.0, -.22, .05, 3, { crown: [0, 0, .008] }); for (const e of [-1, 1]) { const x = e * (w / 2 - .095); rbox(g, x - .095, b, -.4, x + .095, .69, .455, .045, 3, { crown: [.006, .006, .006] }); }
        }
      }),
      seat: S.part('sofas' + key, (g) => rbox(g, -cw / 2 + .006, .385, -.25, cw / 2 - .006, .535, .452, .045, 3, { crown: [0, .024, .008] })),
      back: S.part('sofab' + key, (g) => { rbox(g, -cw / 2 + .012, -.215, -.075, cw / 2 - .012, .215, .07, .06, 3, { crown: [0, .012, .03] }); g.move(0, { rx: -.16, y: .735, z: -.145 }); }),
      leg: S.part('sofal' + key, (g) => { for (const [x, z] of four(w - .04, .86, .07, .02)) leg(g, roll ? 'turned' : kind, x, z, .125, roll ? .075 : .05); }),
      pipe: S.hi ? S.part('sofap' + key, (g) => { const L = roundRect(-cw / 2 + .008, -.448, cw / 2 - .008, .248, .035, 3).map((p) => [p[0], 0, -p[1]]); for (const y of [.415, .507]) tube(g, L.map((p) => [p[0], y, p[2]]), .0055, 5, { closed: true }); }) : null, n, cw,
    };
  };
  // ---- beds. Frame, mattress, a quilt that hangs over the sides, pillows
  const quiltOn = (g, x0, x1, y0, y1, z0, z1, sq) => { // a quilt lying on a bed and hanging to y0, stitched in squares
    const nx = S.hi ? max(12, Math.round((x1 - x0) / .06)) : 8, nz = S.hi ? max(12, Math.round((z1 - z0) / .06)) : 8, st = g.n, w = x1 - x0, d = z1 - z0, drop = y1 - y0, rr = .05;
    const prof = (t, W, both) => { const total = W + (both ? 2 : 1) * drop, s = t * total - (both ? drop : 0); if (s < 0) return [0, s]; if (s > W) return [W, W - s]; return [s, 0]; };   // where along the sheet: across the top, or down a side
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const a = prof(i / nx, w, true), b = prof(j / nz, d, false), dn = min(a[1], b[1]), eg = min(a[0], w - a[0], d - b[0]), px = a[0], pz = b[0], sx = i / nx * (w + 2 * drop), sz = j / nz * (d + drop); let y = dn < 0 ? dn : -max(0, rr - eg) * .35;
      const puff = sq ? .012 * Math.pow(abs(sin(sx / sq * PI)) * abs(sin(sz / sq * PI)), .5) : .006, wav = dn < 0 ? .008 * sin((a[1] < 0 ? pz : px) * 21 + 1) * (dn / -drop) : 0, ox = a[1] < 0 ? (a[0] <= 0 ? -1 : 1) : 0, oz = b[1] < 0 ? 1 : 0;
      g.v(x0 + px + ox * (puff + wav - .004), y1 + y + (dn < 0 ? 0 : puff), z0 + pz + oz * (puff + wav - .004), 0, 1, 0);
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = st + i * (nz + 1) + j, b = a + nz + 1; g.q(a, a + 1, b + 1, b); } g.soft(st);
  };
  S.bed = (kind, w, l, head) => {
    const key = [kind, w, l, head].join(); return {
      frame: S.part('bed' + key, (g) => {
        const h = head, p = .075, X = w / 2 - p / 2; g.grain = 1;
        for (const e of [-1, 1]) for (const [z, H] of [[-l / 2 + p / 2 + .012, h - .06], [l / 2 - p / 2 - .002, .74]]) { rbox(g, e * X - p / 2, 0, z - p / 2, e * X + p / 2, .5, z + p / 2, .008, 1, { stand: 1 }); turn(g, kind === 'turned' ? [[p * .5, .5, 1], [p * .36, .515], [p * .46, .54], [p * .34, .56], [p * .3, .6], [p * .42, H - .1], [p * .3, H - .05], [p * .5, H - .035], [p * .5, H - .015], [p * .3, H], [p * .52, H + .035], [p * .5, H + .06], [p * .25, H + .085], [0, H + .09]] : [[p * .5, .5], [p * .44, .52], [p * .42, H], [p * .3, H + .02], [0, H + .025]], 14, { x: e * X, z }); }
        g.grain = 0; const pan = (z, y0, yS, up, t) => { slab(g, arched(-X + .02, X - .02, y0, (x) => yS + up * Math.pow(max(0, cos(x / X * PI / 2)), .8), 18), front(z - t / 2), t, .008, .008); const m = .1; if (yS - y0 > .3) slab(g, arched(-X + m, X - m, y0 + .12, (x) => yS - .09 + up * Math.pow(max(0, cos(x / (X - m) * PI / 2)), .8), 16), front(z + t / 2 - .002), .014, .01); };
        pan(-l / 2 + .05, .3, h - .16, .15, .045); pan(l / 2 - .04, .3, .6, .11, .045);
        for (const e of [-1, 1]) rbox(g, e * (w / 2 - .02) - .018, .3, -l / 2 + .06, e * (w / 2 - .02) + .018, .45, l / 2 - .06, .006, 1); rbox(g, -w / 2 + .03, .34, -l / 2 + .06, w / 2 - .03, .4, l / 2 - .06, 0, 0);
      }),
    };
  };
  S.mattress = (w, l, y0, y1) => S.part(['matt', w, l, y0, y1].join(), (g) => { rbox(g, -w / 2, y0, -l / 2, w / 2, y1, l / 2, .045, 3, { crown: [0, .008, 0] }); if (S.hi) for (const y of [y0 + .04, y1 - .04]) tube(g, roundRect(-w / 2 - .001, -l / 2 - .001, w / 2 + .001, l / 2 + .001, .05, 3).map((p) => [p[0], y, -p[1]]), .005, 5, { closed: true }); });
  S.quilt = (w, l, y0, y1, sq) => S.part(['quilt', w, l, y0, y1, sq].join(), (g) => quiltOn(g, -w / 2, w / 2, y0, y1, 0, l, sq));
  S.fold = (w, d, y) => S.part(['fold', w, d, y].join(), (g) => { rbox(g, -w / 2, y - .012, -d / 2, w / 2, y + .03, d / 2, .02, 3, { crown: [0, .006, 0] }); });
  S.pillowAt = (w, h, t) => S.part(['pil', w, h, t].join(), (g) => { pillow(g, w, h, t); g.move(0, { rx: -PI / 2 + .12, y: t * .42 }); });
  S.scatter = (w, h, t) => S.part(['scat', w, h, t].join(), (g) => pillow(g, w, h, t));
  // ---------- plants: real leaves round a dark heart, as full as the balls of leaves they replace (you could always hide behind them) ----------
  // a pot with a rolled rim and soil in it: r at the top, h tall. own: the pattern runs round it
  S.pot = (r, h, kind) => S.part(['pot', r, h, kind].join(), (g) => turn(g, kind === 'square' ? [[0, 0], [r * .72, 0, 1], [r * .74, .01], [r * .95, h - .012], [r, h, 1], [r * .9, h, 1], [r * .88, h - .05]] : [[0, 0], [r * .66, 0, 1], [r * .7, h * .03], [r * .8, h * .4], [r * .92, h * .8], [r * .93, h * .82, 1], [r, h * .83], [r * 1.02, h * .9], [r, h * .985], [r * .96, h], [r * .88, h - .008], [r * .86, h - .05]], 22, { own: true }));
  S.soil = (r, h) => S.part(['soil', r, h].join(), (g) => turn(g, [[r * .88, h - .045], [r * .5, h - .03], [0, h - .025]], 14));
  const onBall = (i, n, j) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(max(0, 1 - y * y)), t = i * 2.39996 + (j || 0); return [cos(t) * r, y, sin(t) * r]; };
  // leaves over a ball: c its middle, r its size, n leaves, L how long each is
  const leafBall = (g, c, r, n, L, w, rnd, up) => { for (let i = 0; i < n; i++) { const d = onBall(i, n, rnd() * .5), k = .66 + rnd() * .24; if (d[1] < -.8) continue; const o = [c[0] + d[0] * r[0] * k, c[1] + d[1] * r[1] * k, c[2] + d[2] * r[2] * k], t = rnd() * TAU, q = [d[0] + cos(t) * .55, d[1] * .6 + (up || .35), d[2] + sin(t) * .55]; leaf(g, o, q, L * (.8 + rnd() * .45), w * (.85 + rnd() * .3), .25 + rnd() * .3, rnd); } };
  const heart = (g, c, r, rnd, seg) => { const st = g.n, was = g.own; g.own = true; const m = seg || 6, n = 8; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = i / m * PI, t = j / n * TAU, k = .72; g.v(c[0] + sin(a) * cos(t) * r[0] * k, c[1] + cos(a) * r[1] * k, c[2] + sin(a) * sin(t) * r[2] * k, sin(a) * cos(t), cos(a), sin(a) * sin(t), j / n, i / m); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = st + i * (n + 1) + j; g.q(a, a + 1, a + n + 2, a + n + 1); } g.own = was; };
  S.bush = (v) => S.part('bush' + v, (g) => { const rnd = rand(71 + v * 13), N = S.hi ? 1 : .5; for (const [c, r, n] of [[[0, .33, 0], [.4, .42, .4], 170], [[.12, .74, -.08], [.28, .29, .28], 90]]) { heart(g, c, r, rnd); leafBall(g, c, r, Math.round(n * N), N < 1 ? .22 : .17, N < 1 ? .13 : .09, rnd); } });
  S.trunk = (v) => S.part('trunk' + v, (g) => { g.grain = 1; tube(g, curve([[0, 0, 0], [.02, .3, .01], [-.015, .65, -.01], [.01, 1.05, 0]], 3), .042, 7, { size: (t) => [lerp(1.3, .7, t), lerp(1.3, .7, t)] }); for (const [a, y, l] of [[.4, .7, .5], [2.4, .8, .42], [4.4, .92, .4]]) tube(g, curve([[0, y, 0], [cos(a) * l * .4, y + l * .45, sin(a) * l * .4], [cos(a) * l * .55, y + l * .9, sin(a) * l * .55]], 2), .02, 5, { size: (t) => [lerp(1, .5, t), lerp(1, .5, t)] }); });
  S.crown = (v) => S.part('ficus' + v, (g) => { const rnd = rand(171 + v * 13), N = S.hi ? 1 : .5; for (const [c, k, n] of [[[0, 1.35, 0], .5, 130], [[.22, 1.75, -.12], .38, 84], [[-.2, 1.62, .18], .36, 80], [[.05, 2.05, .05], .3, 60]]) { const r = [k, k * .9, k]; heart(g, c, [r[0] * .94, r[1] * .94, r[2] * .94], rnd, 6); leafBall(g, c, r, Math.round(n * N), N < 1 ? .22 : .17, N < 1 ? .12 : .082, rnd, .1); } });
  // a palm: a ringed trunk and arching fronds, each a rib with leaflets down both sides
  S.palmTrunk = () => S.part('ptrunk', (g) => { const p = [[.075, 0]], n = S.hi ? 14 : 5; for (let i = 0; i < n; i++) { const y = i / n * 1.6, r = lerp(.07, .042, i / n); p.push([r, y + .01], [r * 1.12, y + 1.6 / n * .92], [r * .96, y + 1.6 / n]); } p.push([.03, 1.62], [0, 1.63]); turn(g, p, 9); });
  S.fronds = (v) => S.part('fronds' + v, (g) => {
    const rnd = rand(271 + v * 13), F = S.hi ? 11 : 8, M = S.hi ? 13 : 7;
    for (let k = 0; k < F; k++) {
      const a = k / F * TAU + rnd() * .3, up = k % 3 === 0 ? 1.15 : k % 3 === 1 ? .7 : .3, L = .95 + rnd() * .2, P = (t) => { const r = L * (t * .95 - .1 * t * t * up), y = up * t * .85 - (.55 + up * .32) * t * t; return [cos(a) * r, y, sin(a) * r]; };
      for (let i = 1; i <= M; i++) { const t = i / M, p = P(t * .97), q = P(min(1, t + .03)), d = norm(sub(q, p)), sd = [-sin(a), 0, cos(a)], len = .34 * Math.pow(sin(clamp(t * .86 + .12, 0, 1) * PI), .7) + .06; for (const e of [-1, 1]) leaf(g, p, [d[0] * .75 + sd[0] * e, d[1] * .75 + .12, d[2] * .75 + sd[2] * e], len, (S.hi ? .05 : .08), .5, rnd, { shape: [.4, 1, .6, 0] }); }
      leaf(g, P(.97), sub(P(1), P(.9)), .14, .045, .3, rnd); const was = g.own; g.own = true; tube(g, [0, .25, .5, .75, 1].map(P), .008, 4, { size: (t) => [lerp(1.4, .4, t), lerp(1.4, .4, t)] }); g.own = was;
    }
    heart(g, [0, .02, 0], [.13, .16, .13], rnd, 5);
  });
  // ---------- lamps, vases, columns ----------
  const shade = (g, r0, r1, h, y) => { g.own = true; turn(g, [[r0, y], [r0 + .004, y + .003], [lerp(r0, r1, .5) * .985, y + h * .5], [r1 + .003, y + h - .003], [r1, y + h], [r1 - .006, y + h - .002, 1], [r0 - .008, y + .002], [r0, y]], 22); g.own = false; };
  S.shade = (r0, r1, h) => S.part(['shade', r0, r1, h].join(), (g) => shade(g, r0, r1, h, -h / 2));
  S.standard = (h) => S.part('stlamp' + h, (g) => { turn(g, [[0, 0], [.17, 0, 1], [.175, .008], [.165, .02], [.11, .032], [.05, .046], [.028, .07], [.036, .1], [.02, .125], [.014, .16], [.013, h * .52], [.024, h * .535], [.026, h * .55], [.013, h * .565], [.012, h - .14], [.026, h - .12], [.026, h - .06], [.01, h - .04], [.01, h + .15], [.016, h + .165], [.012, h + .18], [0, h + .19]], 14); });
  S.tableBase = () => S.part('tlbase', (g) => turn(g, [[0, 0], [.07, 0, 1], [.074, .008], [.06, .02], [.03, .03], [.024, .045], [.05, .08], [.062, .115], [.055, .15], [.026, .19], [.02, .21], [.028, .22], [.014, .235], [.012, .31], [0, .31]], 16));
  S.desk = () => ({ base: S.part('dlbase', (g) => { turn(g, [[0, 0], [.08, 0, 1], [.082, .01], [.07, .022], [.03, .032], [.014, .045], [0, .046]], 18); tube(g, curve([[0, .03, 0], [0, .15, -.004], [0, .27, -.01], [0, .33, .02]], 3), .009, 7); for (const e of [-1, 1]) turn(g, [[0, -.01], [.011, -.004], [.011, .004], [0, .01]], 8, { x: e * .145, y: .325, z: .02 }); }), shade: S.part('dlshade', (g) => { const n = S.hi ? 14 : 8, m = 6, st = g.n; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = (i / n - .5), t = lerp(-.25, PI + .25, j / m), r = .075 * (1 - .18 * Math.pow(abs(u) * 2, 4)); g.v(u * .28, .3 + sin(t) * r * .8, .02 - cos(t) * r, 0, sin(t), -cos(t)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = st + i * (m + 1) + j, b = a + m + 1; g.q(a, a + 1, b + 1, b); g.q(a, b, b + 1, a + 1); } }) });
  // a chandelier: a turned stem, curved arms with drip pans and candles, strings of glass drops
  S.chandelier = (r, n) => {
    const key = r + ',' + n, arms = (g, R, y, m, a0, drop) => { for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU, c = cos(a), s = sin(a), P = [[.03, .02], [R * .3, -drop], [R * .62, -drop * .9], [R * .92, -.02], [R, .015]].map(([d, h]) => [c * d, y + h, s * d]); tube(g, curve(P, 3), .012, 5); turn(g, [[0, .0], [.02, .0], [.05, .02], [.052, .026], [.02, .022], [.02, .05]], 8, { x: c * R, y, z: s * R }); } };
    return {
      metal: S.part('chan' + key, (g) => { const inner = 6; turn(g, [[0, -.24], [.018, -.23], [.012, -.21], [.05, -.17], [.085, -.12], [.05, -.06], [.03, -.02], [.055, .02], [.06, .06], [.025, .1], [.02, .3], [.04, .33], [.05, .4], [.03, .46], [.016, .5], [.014, .62], [0, .63]], 16); arms(g, r, .0, n, 0, .11); arms(g, r * .55, .45, inner, .3, .07); tube(g, curve(Array.from({ length: 20 }, (_, i) => [cos(i / 20 * TAU) * r, -.004, sin(i / 20 * TAU) * r]), 1, true), .009, 5, { closed: true }); }),
      wax: S.part('chanw' + key, (g) => { const put = (R, y, m, a0) => { for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU; turn(g, [[.014, .03], [.014, .085], [.006, .09], [.02, .112], [.022, .135], [.012, .165], [0, .19]], 6, { x: cos(a) * R, y, z: sin(a) * R }); } }; put(r, 0, n, 0); put(r * .55, .45, 6, .3); }),
      drops: S.hi ? S.part('chand' + key, (g) => { const drop = (x, y, z, k) => turn(g, [[0, -.03 * k], [.009 * k, -.02 * k], [.004 * k, 0]], 4, { x, y, z }); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; drop(cos(a) * r, -.02, sin(a) * r, 1.6); for (let k = 1; k < 5; k++) { const t = k / 5, q = lerp(a, b, t); drop(cos(q) * r, -.02 - sin(t * PI) * .07, sin(q) * r, 1); } } }) : null,
    };
  };
  S.vase = () => S.part('vase', (g) => { g.own = true; turn(g, [[0, 0], [.078, 0, 1], [.082, .012], [.088, .03], [.135, .1], [.176, .19], [.182, .25], [.15, .32], [.09, .375], [.066, .41], [.066, .45], [.08, .495], [.1, .53], [.104, .54], [.096, .542], [.07, .5], [.058, .45]], 26); });
  // a column: a moulded base, a shaft that swells a little (fluted when asked), and a capital
  S.shaft = (r, h, flutes) => S.part(['shaft', r, h, flutes].join(), (g) => {
    const n = S.hi ? (flutes ? 48 : 30) : 16, y0 = .25, y1 = h - .25, rows = S.hi ? 9 : 4, st = g.n; g.own = true;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= rows; j++) { const t = i / n * TAU + PI, k = j / rows, R = r * (1 - .1 * Math.pow(k, 1.6)) * (flutes && S.hi && i % 2 === 0 && j > 0 && j < rows ? .955 : 1); g.v(sin(t) * R, lerp(y0 + .1, y1 - .1, k), cos(t) * R, sin(t), 0, cos(t), i / n, k); } for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = st + i * (rows + 1) + j, b = a + rows + 1; g.q(a, b, b + 1, a + 1); } if (flutes) g.soft(st);
    const seg = S.hi ? 30 : 16; turn(g, [[r + .06, y0], [r + .064, y0 + .02], [r + .05, y0 + .042], [r + .012, y0 + .05], [r + .008, y0 + .066], [r + .034, y0 + .075], [r + .03, y0 + .095], [r, y0 + .1]], seg); turn(g, [[r * .9, y1 - .1], [r * .9 + .022, y1 - .09], [r * .9 + .022, y1 - .075], [r * .9 + .004, y1 - .066], [r * .92, y1 - .04], [r + .05, y1 - .012], [r + .06, y1]], seg);
  });
  S.plinthBlock = (r, h) => S.part(['pblock', r, h].join(), (g) => { const a = r + .07; rbox(g, -a, 0, -a, a, .2, a, .008, 1, { stand: 1 }); rbox(g, -a + .02, .2, -a + .02, a - .02, .25, a - .02, .012, 1); rbox(g, -a, h - .19, -a, a, h - .12, a, .012, 1); rbox(g, -a + .02, h - .25, -a + .02, a - .02, h - .19, a - .02, .012, 1); rbox(g, -a - .012, h - .12, -a - .012, a + .012, h, a + .012, .006, 1); });
  S.balloon = () => S.part('balloon', (g) => { g.own = true; turn(g, [[.004, -.272], [.02, -.266], [.006, -.248], [.06, -.19], [.145, -.07], [.188, .06], [.172, .17], [.095, .24], [0, .256]], 14); });
  S.bean = () => S.part('bean', (g) => { const st = g.n, n = S.hi ? 20 : 10, m = S.hi ? 12 : 7; g.own = true; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n * TAU, a = j / m * PI, y = -cos(a), r = sin(a), back = smooth(.1, 1, y) * (1 + .5 * -cos(t)); g.v(sin(t) * r * (.44 - .06 * smooth(0, 1, y)) * (1 + .03 * cos(t * 6)), max(-.3, (y < 0 ? y * .34 : y * .3) + .06 * back * r - .09 * (1 - smooth(0, .5, r)) * smooth(0, 1, y)), cos(t) * r * .44 * (1 + .03 * cos(t * 6)) - .05 * smooth(0, 1, y), 0, 0, 0, i / n, j / m); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = st + i * (m + 1) + j, b = a + m + 1; g.q(a, b, b + 1, a + 1); } g.soft(st); });
  S.cone = () => S.part('cone', (g) => { rbox(g, -.19, -.2, -.19, .19, -.172, .19, .012, 1, { stand: 1 }); turn(g, [[.15, -.172], [.135, -.16], [.03, .185], [.022, .2], [.012, .2], [.012, .16]], 18); });
  // ---------- the grand piano (keys at the front, -z, its curved tail behind), lid propped open ----------
  S.piano = () => ({
    body: S.part('piano', (g) => {
      const tail = [[.75, -.9], [.75, .1], [.72, .3], [.6, .46], [.46, .62], [.42, .8], [.34, .96], [.16, 1.04], [-.08, 1.05], [-.36, 1.02], [-.56, .9], [-.7, .74], [-.75, .5], [-.75, -.9]], C = curve(tail.slice(1, 13).map((p) => [p[0], p[1], 0]), 3).map((p) => [p[0], -p[1]]), O = [[-.75, .9], ...[[.75, .9]], ...C].map((p) => p), out = O.slice().reverse();
      const ac = (o) => { let a = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? o : o.slice().reverse(); }, L = ac(O);
      slab(g, L, lying(.64, 0, 0), .33, .008, .008); slab(g, L.map((p) => [p[0] * .955, p[1] * .955 + .02]), lying(.955, 0, 0), .012, 0);   // the case and the soundboard
      rbox(g, -.75, .66, -1.15, .75, .765, -.88, .012, 1); for (const e of [-1, 1]) rbox(g, e * .75, .74, -1.15, e * .69, .965, -.86, .022, 2); rbox(g, -.7, .76, -.93, .7, .975, -.88, .006, 1); rbox(g, -.45, .97, -.8, .45, 1.2, -.785, .006, 1); rbox(g, -.45, .965, -.86, .45, .98, -.76, .004, 1);
      // the lid: the same outline, hinged on the straight side and held up on a prop
      const st = g.n; slab(g, ac([[-.76, .42], [.76, .42], ...C]), lying(0, 0, 0), .018, .005, .005); g.move(st, { x: .76 }); g.move(st, { rz: .56, x: -.76, y: .985 }); beam(g, [[.6, .97, .02], [.36, 1.675, .02]], .014, .014, .003);
      for (const [a, b] of [[-.62, -.95], [.62, -.95], [-.05, .8]]) { turn(g, [[0, .05], [.03, .05], [.034, .09], [.03, .12], [.05, .3], [.062, .48], [.05, .54], [.07, .56], [.07, .59], [.055, .61], [.075, .645], [0, .645]], 14, { x: a, z: b }); }
      for (const e of [-1, 1]) beam(g, [[e * .06, .2, -.62], [e * .09, .64, -.62]], .025, .025, .006); rbox(g, -.13, .13, -.68, .13, .2, -.56, .012, 1); g.flip(0);
    }),
    brass: S.part('pianob', (g) => { for (const [a, b] of [[-.62, -.95], [.62, -.95], [-.05, .8]]) { const s = g.n; turn(g, [[0, -.014], [.026, -.014], [.03, -.008], [.03, .008], [.026, .014], [0, .014]], 12); g.move(s, { rz: PI / 2 }); g.move(s, { x: a, y: .03, z: b }); turn(g, [[.02, .03], [.034, .055], [0, .056]], 10, { x: a, z: b }); } for (let k = -1; k < 2; k++) beam(g, curve([[k * .05, .15, -.64], [k * .05, .145, -.72], [k * .05, .13, -.76]], 2), .022, .01, .003); }),
    keys: S.part('pianok', (g) => { const n = 52, w = 1.36 / n; for (let i = 0; i < n; i++) rbox(g, -.68 + i * w + .0008, .765, -1.125, -.68 + (i + 1) * w - .0008, .792, -.93, S.hi ? .0025 : 0, S.hi ? 1 : 0, { stand: 1 }); }),
    black: S.part('pianox', (g) => { const n = 52, w = 1.36 / n; for (let i = 0; i < n - 1; i++) if ([0, 1, 3, 4, 5].indexOf(i % 7) >= 0) rbox(g, -.68 + (i + 1) * w - w * .28, .785, -1.055, -.68 + (i + 1) * w + w * .28, .805, -.93, .003, S.hi ? 1 : 0, { stand: 1 }); }),
    seat: S.part('pianos', (g) => { rbox(g, -.4, .41, -.175, .4, .5, .175, .03, 3, { crown: [0, .014, .004] }); }),
    seatLeg: S.part('pianol', (g) => { rbox(g, -.385, .37, -.16, .385, .42, .16, .006, 1); for (const [x, z] of [[-.35, -.125], [.35, -.125], [-.35, .125], [.35, .125]]) leg(g, 'turned', x, z, .37, .05); }),
  });
  // ---------- a fireplace: a moulded surround with carved brackets, a hearth, an iron grate and logs ----------
  S.fireplace = () => ({
    stone: S.part('fire', (g) => {
      for (const e of [-1, 1]) { rbox(g, e * 1.2, 0, -.3, e * .75, 1.25, .235, .01, 1, { stand: 1 }); rbox(g, e * 1.22, 0, -.3, e * .74, .14, .262, .012, 1, { stand: 1 }); rbox(g, e * 1.13, .24, .22, e * .83, 1.0, .255, .01, 1); rbox(g, e * 1.09, .28, .24, e * .87, .96, .25, .004, 1); rbox(g, e * 1.22, 1.08, -.3, e * .74, 1.14, .27, .014, 2);
        slab(g, [[.0, 0], [.1, .05], [.13, .12], [.13, .2], [0, .2]], { o: [e * .975 + .06, 1.06, .235], u: [0, 0, 1], v: [0, 1, 0] }, .12, .006, .006); }
      rbox(g, -.76, .95, -.3, .76, 1.25, .235, .01, 1); rbox(g, -.68, 1.0, .22, .68, 1.18, .25, .01, 1); rbox(g, -.77, .93, -.3, .77, .965, .255, .012, 1); turn(g, [[0, 0], [.075, 0], [.07, .02], [.045, .028], [.03, .018], [0, .022]], 14); g.move(g.n - (S.hi ? 15 : 9) * 6, { rx: PI / 2 }); g.move(g.n - (S.hi ? 15 : 9) * 6, { y: 1.09, z: .248 });
      rbox(g, -.8, 0, -.3, .8, .06, .42, .014, 2, { stand: 1 });
    }),
    shelf: S.part('mantel', (g) => { rbox(g, -1.37, 1.305, -.3, 1.37, 1.36, .37, .014, 2); rbox(g, -1.32, 1.275, -.3, 1.32, 1.31, .335, .01, 1); rbox(g, -1.27, 1.25, -.3, 1.27, 1.28, .3, .008, 1); }),
    iron: S.part('grate', (g) => { for (const e of [-1, 1]) { tube(g, curve([[e * .36, .06, .2], [e * .38, .12, .2], [e * .36, .3, .19], [e * .37, .36, .19]], 3), .014, 6); turn(g, [[0, 0], [.022, .012], [.026, .03], [.016, .05], [0, .058]], 10, { x: e * .37, y: .35, z: .19 }); beam(g, [[e * .36, .14, .18], [e * .34, .14, -.12]], .02, .02, .004); } for (let i = 0; i < 7; i++) beam(g, [[-.27 + i * .09, .14, .18], [-.27 + i * .09, .27, .185]], .012, .012, .002); for (const y of [.14, .27]) beam(g, [[-.36, y, .18], [.36, y, .18]], .016, .016, .003, { side: [0, 1, 0] }); }),
    logs: S.part('logs', (g) => { const L = (a, b, r) => tube(g, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .01, (a[2] + b[2]) / 2], b], r, 8); g.grain = 0; L([-.3, .2, .1], [.28, .19, .12], .05); L([-.27, .2, -.02], [.3, .2, -.01], .055); L([-.2, .29, .08], [.24, .3, .02], .048); L([-.05, .33, -.05], [.2, .27, .13], .036); }),
  });
  // ---------- painted fronts made solid. rel: what the painter wrote down (see rel() in index.html), in the picture's own pixels, cw x ch of them:
  //   o an opening in the front; inside one: b a box or book, c a tin or bottle, e something round; on the front: d a raised door or drawer, k a handle, r a round door, p a picture rail
  // w x h metres, facing +z with its front at z = 0; D how deep the openings go. Each thing keeps the bit of the picture it was painted with.
  //   x a gap painted over what was there, f folded cloth
  S.relief = (key, w, h, D, rel, cw, ch, n) => {
    const thin = D < .05; if (thin && !rel.some((r) => r[0] === 'd' || r[0] === 'k' || r[0] === 'r')) return null; if (thin) rel = rel.filter((r) => 'dkr'.indexOf(r[0]) >= 0);
    return S.part(['relief', key, w.toFixed(3), h.toFixed(3), D.toFixed(3), n].join(), (g) => {
    const list = []; for (const r of rel) { if (r[0] !== 'x') { list.push(r.slice()); continue; } for (const b of list) if ('bcef'.indexOf(b[0]) >= 0 && b[1] < r[1] + r[3] && b[1] + b[3] > r[1] && b[2] < r[2] + r[4] && b[2] + b[4] > r[2]) { if (b[1] < r[1]) b[3] = r[1] - b[1]; else if (b[1] + b[3] > r[1] + r[3]) { b[3] -= r[1] + r[3] - b[1]; b[1] = r[1] + r[3]; } else b[3] = 0; } } rel = list;
    g.own = true; const W = w / n, rnd = rand(key.length * 77 + 5);
    for (let q = 0; q < n; q++) {
      const X = -w / 2 + q * W, U = (x) => x / cw, V = (y) => 1 - y / ch, px = (x) => X + x / cw * W, py = (y) => h - y / ch * h, eps = .35;
      const quad = (a, b, c, d, nx, ny, nz, uv) => { const i = g.v(a[0], a[1], a[2], nx, ny, nz, uv[0], uv[1]); g.v(b[0], b[1], b[2], nx, ny, nz, uv[2], uv[3]); g.v(c[0], c[1], c[2], nx, ny, nz, uv[4], uv[5]); g.v(d[0], d[1], d[2], nx, ny, nz, uv[6], uv[7]); g.q(i, i + 1, i + 2, i + 3); };
      const face = (x0, y0, x1, y1, z) => quad([px(x0), py(y1), z], [px(x1), py(y1), z], [px(x1), py(y0), z], [px(x0), py(y0), z], 0, 0, 1, [U(x0), V(y1), U(x1), V(y1), U(x1), V(y0), U(x0), V(y0)]);
      const O = rel.filter((r) => r[0] === 'o'), xs = [...new Set([0, cw, ...O.flatMap((r) => [r[1], r[1] + r[3]])])].map((v) => clamp(v, 0, cw)).sort((a, b) => a - b), ys = [...new Set([0, ch, ...O.flatMap((r) => [r[2], r[2] + r[4]])])].map((v) => clamp(v, 0, ch)).sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; if (xs[i + 1] - xs[i] < .01 || ys[j + 1] - ys[j] < .01 || O.some((r) => x > r[1] && x < r[1] + r[3] && y > r[2] && y < r[2] + r[4])) continue; face(xs[i], ys[j], xs[i + 1], ys[j + 1], 0); }
      for (const r of O) {
        const x0 = clamp(r[1], 0, cw), x1 = clamp(r[1] + r[3], 0, cw), y0 = clamp(r[2], 0, ch), y1 = clamp(r[2] + r[4], 0, ch), d = r[5] ? min(D, r[5]) : D, a = px(x0), b = px(x1), t = py(y0), u = py(y1); face(x0, y0, x1, y1, -d);
        const edge = (p, q2, nx, ny, uv) => quad([p[0], p[1], 0], [p[0], p[1], -d], [q2[0], q2[1], -d], [q2[0], q2[1], 0], nx, ny, 0, [uv[0], uv[1], uv[6], uv[7], uv[4], uv[5], uv[2], uv[3]]), k = 1.5;
        edge([b, u], [a, u], 0, 1, [U(x1), V(min(ch - .5, y1 + k)), U(x0), V(min(ch - .5, y1 + k)), U(x0), V(min(ch - .5, y1 + k)), U(x1), V(min(ch - .5, y1 + k))]); edge([a, t], [b, t], 0, -1, [U(x0), V(max(.5, y0 - k)), U(x1), V(max(.5, y0 - k)), U(x1), V(max(.5, y0 - k)), U(x0), V(max(.5, y0 - k))]);
        edge([a, u], [a, t], 1, 0, [U(max(.5, x0 - k)), V(y1), U(max(.5, x0 - k)), V(y0), U(max(.5, x0 - k)), V(y0), U(max(.5, x0 - k)), V(y1)]); edge([b, t], [b, u], -1, 0, [U(min(cw - .5, x1 + k)), V(y0), U(min(cw - .5, x1 + k)), V(y1), U(min(cw - .5, x1 + k)), V(y1), U(min(cw - .5, x1 + k)), V(y0)]);
      }
      // a thing with a front that bulges: m strips across, b how far the middle stands out beyond its edges, from z0 (its edges) back to z1
      const block = (x0, y0, x1, y1, z0, z1, m, b, top) => {
        const st = g.n; for (let i = 0; i <= m; i++) { const t = i / m, a = (t - .5) * PI, x = m > 2 ? lerp(x0, x1, sin(a) * .5 + .5) : lerp(x0, x1, t), z = z0 + b * (m > 2 ? cos(a) : 1 - (2 * t - 1) * (2 * t - 1)), nx = b ? sin(a) * (m > 2 ? 1 : .55) : 0, nz = Math.sqrt(1 - nx * nx); for (const y of [y1, y0]) g.v(px(x), py(y), z, nx, 0, nz, U(clamp(x, x0 + eps, x1 - eps)), V(clamp(y, y0 + eps, y1 - eps))); }
        for (let i = 0; i < m; i++) { const a = st + i * 2; g.q(a, a + 2, a + 3, a + 1); }
        const uv = (x, y) => [U(clamp(x, x0 + 1, x1 - 1)), V(clamp(y, y0 + 1, y1 - 1))]; quad([px(x0), py(y1), z1], [px(x0), py(y1), z0], [px(x0), py(y0), z0], [px(x0), py(y0), z1], -1, 0, 0, [...uv(x0, y1), ...uv(x0, y1), ...uv(x0, y0), ...uv(x0, y0)]); quad([px(x1), py(y1), z0], [px(x1), py(y1), z1], [px(x1), py(y0), z1], [px(x1), py(y0), z0], 1, 0, 0, [...uv(x1, y1), ...uv(x1, y1), ...uv(x1, y0), ...uv(x1, y0)]);
        if (top !== 0) { const c = uv((x0 + x1) / 2, y0 + 1); if (m > 2) { const o = g.v(px((x0 + x1) / 2), py(y0), z0, 0, 1, 0, c[0], c[1]), s = g.n; for (let i = 0; i <= m; i++) { const j = (st + i * 2 + 1) * 3; g.v(g.P[j], g.P[j + 1], g.P[j + 2], 0, 1, 0, c[0], c[1]); } for (let i = 0; i < m; i++) g.t(o, s + i, s + i + 1); } quad([px(x0), py(y0), z0 + (m > 2 ? 0 : b * .5)], [px(x1), py(y0), z0 + (m > 2 ? 0 : b * .5)], [px(x1), py(y0), z1], [px(x0), py(y0), z1], 0, 1, 0, [...c, ...c, ...c, ...c]); }
      };
      const dome = (x0, y0, x1, y1, z0, b) => { const st = g.n, A = 9, R = 3, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2; g.v(px(cx), py(cy), z0 + b, 0, 0, 1, U(cx), V(cy)); for (let i = 1; i <= R; i++) for (let j = 0; j < A; j++) { const a = i / R * PI / 2, t = j / A * TAU, s = sin(a), x = cx + cos(t) * s * rx, y = cy - sin(t) * s * ry; g.v(px(x), py(y), z0 + b * cos(a), cos(t) * s, sin(t) * s, cos(a) + .05, U(cx + cos(t) * s * (rx - .8)), V(cy - sin(t) * s * (ry - .8))); } for (let j = 0; j < A; j++) { const k = (j + 1) % A; g.t(st, st + 1 + j, st + 1 + k); for (let i = 0; i < R - 1; i++) { const a = st + 1 + i * A; g.q(a + j, a + A + j, a + A + k, a + k); } } };
      for (const r of rel) {
        const [k, x0, y0, rw, rh, e] = r, x1 = x0 + rw, y1 = y0 + rh, mw = rw / cw * W; if (x1 > cw + 1 || rw < 1) continue;
        if (k === 'b') block(x0, y0, x1, y1, -(.004 + rnd() * min(.05, D * .3)) - min(.01, mw * .2), -D, e === 'spine' ? 2 : 1, e === 'spine' ? min(.01, mw * .22) : 0);
        else if (k === 'c') block(x0, y0, x1, y1, -.01 - rnd() * .015 - min(mw / 2, D * .5), -.02 - min(mw, D * .9), 5, min(mw / 2, D * .5));
        else if (k === 'e') dome(x0, y0, x1, y1, -.012 - min(mw / 2, D * .6), e || min(mw / 2, D * .6)); else if (k === 'f') block(x0, y0, x1, y1, -.02, -D, 2, .012);
        else if (k === 'd') { const t = e || .012, b = min(.006, t * .6), i = b / W * cw, j = b / h * ch; face(x0 + i, y0 + j, x1 - i, y1 - j, t); const c = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]], ci = [[x0 + i, y1 - j], [x1 - i, y1 - j], [x1 - i, y0 + j], [x0 + i, y0 + j]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]]; for (let q2 = 0; q2 < 4; q2++) { const a = c[q2], d = c[(q2 + 1) % 4], ai = ci[q2], di = ci[(q2 + 1) % 4], m = N[q2], P = (p, z) => [px(p[0]), py(p[1]), z], Q = (p) => [U(p[0]), V(p[1])]; quad(P(a, t - b), P(d, t - b), P(di, t), P(ai, t), m[0] * .7, m[1] * .7, .7, [...Q(a), ...Q(d), ...Q(di), ...Q(ai)]); quad(P(a, 0), P(d, 0), P(d, t - b), P(a, t - b), m[0], m[1], 0, [...Q(a), ...Q(d), ...Q(d), ...Q(a)]); } }
        else if (k === 'k') { const z = e || .012, wide = rw / cw * W > rh / ch * h, a = px(x0), b = px(x1), c = py(y1), d = py(y0), cu = U((x0 + x1) / 2), cv = V((y0 + y1) / 2), st = g.n, s = min(wide ? d - c : b - a, .022) / 2, mx = (a + b) / 2, my = (c + d) / 2, L = wide ? [[a + s, my, z], [a + s, my, z + .02], [b - s, my, z + .02], [b - s, my, z]] : [[mx, c + s, z], [mx, c + s, z + .02], [mx, d - s, z + .02], [mx, d - s, z]]; if (abs((b - a) - (d - c)) < .012) turn(g, [[s * .5, 0], [s * .45, .008], [s * 1.1, .014], [s * 1.1, .02], [s * .7, .026], [0, .027]], 8); else sweep(g, L, ringSec(s * .75, 5), { side: wide ? [0, 1, 0] : [1, 0, 0], caps: 0 }); if (abs((b - a) - (d - c)) < .012) { g.move(st, { rx: PI / 2 }); g.move(st, { x: mx, y: my, z }); } for (let i = st; i < g.n; i++) { g.U[i * 2] = cu; g.U[i * 2 + 1] = cv; } }
        else if (k === 'r') dome(x0, y0, x1, y1, .002, e || .03);
      }
    }
  }); };
  // the case of a cupboard, bookcase or chest behind such a front: w x h x d, a plinth at the bottom and a lip on top; its own front edge at z = d / 2
  S.carcass = (b, f) => { const g = new Shape(), w = f < 2 ? b.z1 - b.z0 : b.x1 - b.x0, d = f < 2 ? b.x1 - b.x0 : b.z1 - b.z0, h = b.y1 - b.y0, z = d / 2; rbox(g, -w / 2, 0, -z, w / 2, h - .012, z - .002, .003, 1, { stand: 1, skip: [4] }); rbox(g, -w / 2 - .01, h - .028, -z, w / 2 + .01, h + .004, z + .014, .008, 1); rbox(g, -w / 2 - .005, 0, -z, w / 2 + .005, .055, z + .008, .004, 1, { stand: 1 }); g.move(0, { ry: [PI / 2, -PI / 2, 0, 0, 0, PI][f], x: (b.x0 + b.x1) / 2, y: b.y0, z: (b.z0 + b.z1) / 2 }); return finish(g); };
  // ---------- mouldings: a profile [[out from the wall, up] ...] from the bottom up, run L metres along l, out along o, up along u, from p. ends: close them
  const PROF = {
    base: (h, t) => [[0, 0], [t, 0], [t, h * .7], [t * .86, h * .74], [t * .8, h * .78], [t * .62, h * .84], [t * .5, h * .92], [t * .3, h * .98], [0, h]],
    rail: (h, t) => [[0, 0], [t * .3, 0], [t * .42, h * .14], [t * .5, h * .3], [t * .86, h * .42], [t, h * .56], [t * .98, h * .72], [t * .84, h * .86], [t * .55, h * .92], [t * .5, h], [0, h]],
    crown: (h, t) => [[0, 0], [t * .16, 0], [t * .18, h * .08], [t * .1, h * .12], [t * .14, h * .28], [t * .28, h * .48], [t * .5, h * .64], [t * .72, h * .74], [t * .74, h * .82], [t * .92, h * .85], [t, h * .92], [t, h]],
    case: (w, t) => [[0, 0], [t * .5, 0], [t * .62, w * .05], [t * .66, w * .11], [t * .5, w * .15], [t * .56, w * .2], [t * .74, w * .5], [t * .8, w * .72], [t * .98, w * .78], [t, w * .86], [t * .9, w * .96], [t * .6, w], [0, w]],
    head: (h, t) => [[0, 0], [t * .5, 0], [t * .56, h * .3], [t * .7, h * .5], [t * .95, h * .66], [t, h * .74], [t, h * .96], [t * .9, h], [0, h]],
    sill: (h, t) => [[0, 0], [t * .5, 0], [t * .62, h * .2], [t * .94, h * .42], [t, h * .6], [t * .98, h * .84], [t * .9, h], [0, h]],
  };
  S.run = (g, prof, a, b, p, o, u, l, L, ends) => {
    const Q = PROF[prof](a, b), s = dot(cross(o, u), l) > 0, n = Q.length, seg = Q.slice(1).map((q, i) => { const x = q[0] - Q[i][0], y = q[1] - Q[i][1], k = Math.hypot(x, y) || 1; return [y / k, -x / k]; }), at = (q, t) => [0, 1, 2].map((e) => p[e] + o[e] * q[0] + u[e] * q[1] + l[e] * t), nv = (m) => { const k = Math.hypot(m[0], m[1]) || 1; return [0, 1, 2].map((e) => (o[e] * m[0] + u[e] * m[1]) / k); };
    for (let i = 0; i < n - 1; i++) { const m = seg[i], pr = seg[i - 1], nx = seg[i + 1], sm = (q) => q && q[0] * m[0] + q[1] * m[1] > .75, na = nv(sm(pr) ? [m[0] + pr[0], m[1] + pr[1]] : m), nb = nv(sm(nx) ? [m[0] + nx[0], m[1] + nx[1]] : m), A = g.v(...at(Q[i], 0), ...na), B = g.v(...at(Q[i + 1], 0), ...nb), C = g.v(...at(Q[i + 1], L), ...nb), D = g.v(...at(Q[i], L), ...na); if (s) g.q(A, B, C, D); else g.q(A, D, C, B); }
    if (ends) for (const t of [0, L]) { const k = t ? 1 : -1, N = [l[0] * k, l[1] * k, l[2] * k], c = g.v(...at([0, (Q[0][1] + Q[n - 1][1]) / 2], t), ...N), q = Q.map((v) => g.v(...at(v, t), ...N)); for (let i = 0; i < n - 1; i++) if (s === !!t) g.t(c, q[i], q[i + 1]); else g.t(c, q[i + 1], q[i]); }
  };
  // a picture or window frame: a moulding [[in from the outer edge, out from the wall] ...] mitred round a w x h rectangle, its middle at p
  S.ring = (g, Q, w, h, p, x, y, z) => {
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], s = dot(cross(x, y), z) > 0, at = (k, q) => [0, 1, 2].map((e) => p[e] + x[e] * C[k][0] * (w / 2 - q[0]) + y[e] * C[k][1] * (h / 2 - q[0]) + z[e] * q[1]);
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, out = k % 2 ? [0, 1, 2].map((e) => x[e] * (k === 1 ? 1 : -1)) : [0, 1, 2].map((e) => y[e] * (k === 2 ? 1 : -1)), dir = Q.slice(1).map((q, i) => { const a = q[0] - Q[i][0], b = q[1] - Q[i][1], l = Math.hypot(a, b) || 1; return [b / l, a / l]; });
      for (let i = 0; i < Q.length - 1; i++) { const m = dir[i], nn = (o) => { const r = o && o[0] * m[0] + o[1] * m[1] > .75 ? [m[0] + o[0], m[1] + o[1]] : m, l = Math.hypot(r[0], r[1]) || 1; return [0, 1, 2].map((e) => (out[e] * r[0] + z[e] * r[1]) / l); }, na = nn(dir[i - 1]), nb = nn(dir[i + 1]), A = g.v(...at(k, Q[i]), ...na), B = g.v(...at(j, Q[i]), ...na), D = g.v(...at(j, Q[i + 1]), ...nb), E = g.v(...at(k, Q[i + 1]), ...nb); if (s) g.q(A, B, D, E); else g.q(A, E, D, B); } }
  };
  S.PICTURE = (fw, t) => [[0, 0], [0, t * .7], [fw * .06, t * .92], [fw * .2, t], [fw * .36, t * .92], [fw * .5, t * .62], [fw * .66, t * .46], [fw * .8, t * .5], [fw * .92, t * .44], [fw, t * .3], [fw, 0]];
  S.WINDOW = (fw, t) => [[0, 0], [0, t * .7], [fw * .08, t * .86], [fw * .3, t], [fw * .62, t * .94], [fw * .7, t * .72], [fw * .9, t * .6], [fw, t * .5], [fw, 0]];
  // hanging cloth: w wide, h tall, falling in n folds within `deep`. Drawn front and back; the pattern goes across it once
  S.drape = (w, h, deep, n) => S.part(['drape', w, h, deep, n].join(), (g) => {
    g.own = true; const m = S.hi ? n * 6 : n * 3, r = S.hi ? 5 : 2, A = min(deep * .46, .055);
    for (const s of [1, -1]) { const st = g.n; for (let i = 0; i <= m; i++) for (let j = 0; j <= r; j++) { const u = i / m, v = j / r, k = lerp(1, .55, v * v) * A, wob = .25 * sin(u * 9 + v * 2.2) * A * (1 - v), z = -cos(u * n * TAU) * k * .8 + wob * .5 + s * .003; g.v((u - .5) * w, -h * (1 - v) + (j ? 0 : .012 * (sin(u * n * TAU) * .5 + .5)), z, 0, 0, s, s > 0 ? u : 1 - u, v); } for (let i = 0; i < m; i++) for (let j = 0; j < r; j++) { const a = st + i * (r + 1) + j, b = a + r + 1; if (s > 0) g.q(a, b, b + 1, a + 1); else g.q(a, a + 1, b + 1, b); } g.soft(st); }
  });
  S.pole = (L) => S.part('pole' + L, (g) => { tube(g, [[-L / 2, 0, 0], [L / 2, 0, 0]], .016, 8); for (const e of [-1, 1]) { const st = g.n; turn(g, [[.016, 0], [.026, .008], [.026, .02], [.014, .03], [.036, .055], [.036, .075], [.018, .1], [0, .106]], 10); g.move(st, { rz: -e * PI / 2, x: e * L / 2 }); } });
  // ---------- everyday things ----------
  // a desk: a rounded top on two side panels, a modesty panel, a cable tray; a monitor on a stand; a keyboard and mouse
  S.monitor = () => ({
    body: S.part('monb', (g) => { rbox(g, -.12, 0, -.075, .12, .012, .085, .006, 1); beam(g, curve([[0, .008, -.045], [0, .1, -.05], [0, .22, -.032]], 3), .045, .014, .004); rbox(g, -.275, .112, -.022, .275, .455, .006, .008, 1); rbox(g, -.16, .18, -.05, .16, .39, -.018, .016, 2); rbox(g, -.275, .112, .004, -.265, .455, .012, .002, 0); rbox(g, .265, .112, .004, .275, .455, .012, .002, 0); rbox(g, -.265, .445, .004, .265, .455, .012, .002, 0); rbox(g, -.265, .112, .004, .265, .13, .012, .002, 0); rbox(g, -.21, .001, .16, .2, .016, .29, .005, 1); const st = g.n; pillow(g, .062, .1, .05, { n: 5 }); g.move(st, { rx: PI / 2, x: .27, y: .012, z: .225 }); }),
    screen: S.part('mons', (g) => { rbox(g, -.265, .13, .004, .265, .445, .0075, 0, 0, { skip: [0, 1, 2, 3, 5] }); }),
  });
  S.keys = () => S.part('kbd', (g) => { const n = S.hi ? 12 : 1; for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) rbox(g, -.2 + i * .392 / n, .014, .173 + r * .028, -.2 + (i + 1) * .392 / n - .005, .021, .173 + r * .028 + .022, 0, 0, { stand: 1, skip: [5] }); });
  // a long counter: panelled front, kick plate, a top with a rounded lip
  S.slabTop = (w, d, th) => S.part(['stop', w, d, th].join(), (g) => rbox(g, -w / 2, 0, -d / 2, w / 2, th, d / 2, min(.014, th * .42), 2));
  // a headboard with buttoned squares
  S.tufted = (w, h, t) => S.part(['tuft', w, h, t].join(), (g) => { rbox(g, -w / 2, 0, -t / 2, w / 2, h, t / 2 - .02, .02, 2, { stand: 1 }); const cw = .3, n = max(2, Math.round(w / cw)), m = max(1, Math.round((h - .45) / .28)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = -w / 2 + (i + .5) * w / n, y = .45 + (j + .5) * (h - .47) / m; rbox(g, x - w / n / 2 + .002, y - (h - .47) / m / 2 + .002, t / 2 - .05, x + w / n / 2 - .002, y + (h - .47) / m / 2 - .002, t / 2 + .012, .024, 2, { crown: [0, 0, .012], skip: [5] }); } });
  S.bunk = () => S.part('bunk', (g) => {
    const w = 1, l = 2; g.grain = 1; for (const [x, z] of four(w, l, .07, .02)) { rbox(g, x - .035, 0, z - .035, x + .035, 1.72, z + .035, .008, 1, { stand: 1 }); turn(g, [[.02, 1.72], [.036, 1.74], [.036, 1.77], [0, 1.79]], 10, { x, z }); } g.grain = 0;
    for (const y of [.34, 1.3]) { for (const e of [-1, 1]) { rbox(g, e * (w / 2 - .02) - .014, y - .03, -l / 2 + .05, e * (w / 2 - .02) + .014, y + .11, l / 2 - .05, .006, 1); rbox(g, -w / 2 + .05, y - .03, e * (l / 2 - .055) - .014, w / 2 - .05, y + .11, e * (l / 2 - .055) + .014, .006, 1); } rbox(g, -w / 2 + .03, y, -l / 2 + .05, w / 2 - .03, y + .05, l / 2 - .05, 0, 0); }
    for (const e of [-1, 1]) { for (const y of [.62, .8]) if (e < 0) rbox(g, -w / 2 + .05, y, e * (l / 2 - .055) - .012, w / 2 - .05, y + .1, e * (l / 2 - .055) + .012, .008, 1); slab(g, arched(-w / 2 + .05, w / 2 - .05, 1.42, (x) => 1.6 + .1 * cos(x / (w / 2 - .05) * PI / 2), 12), front(e * (l / 2 - .055) - .012), .024, .006, .006); }
    for (const [y, e] of [[1.52, -1], [1.66, -1], [1.52, 1], [1.66, 1]]) rbox(g, e * (w / 2 - .02) - .012, y, -l / 2 + .05, e * (w / 2 - .02) + .012, y + .07, e > 0 ? l / 2 - .78 : l / 2 - .05, .008, 1);
  });
  S.ladder = () => S.part('ladder', (g) => { g.grain = 1; for (const s of [0, .28]) beam(g, [[s + .015, 0, 0], [s + .015, 1.66, 0]], .032, .05, .008); g.grain = 0; for (let i = 0; i < 5; i++) tube(g, [[.015, .24 + i * .28, 0], [.295, .24 + i * .28, 0]], .014, 8); });
  // ---- the bathroom: a basin set in a cabinet with a tap, a toilet, a shower tray and head
  S.basin = () => S.part('basin', (g) => { turn(g, [[.2, .85], [.235, .865], [.262, .9], [.272, .935], [.268, .945], [.25, .945], [.235, .93], [.18, .885], [.06, .872], [0, .87]], 28, { sx: 1.15, sz: .8, z: .02 }); });
  S.tap = () => S.part('tap', (g) => { turn(g, [[0, 0], [.028, 0, 1], [.028, .008], [.016, .016], [.014, .09], [0, .092]], 12); tube(g, curve([[0, .07, 0], [0, .16, .005], [0, .205, .05], [0, .19, .11], [0, .165, .125]], 4), .011, 8); for (const e of [-1, 1]) { turn(g, [[0, 0], [.02, 0, 1], [.02, .006], [.011, .014], [.011, .035], [0, .036]], 10, { x: e * .09 }); tube(g, [[e * .09 - .028, .04, 0], [e * .09 + .028, .04, 0]], .007, 6); } });
  S.toilet = () => S.part('toilet', (g) => {
    const sec = (x, zf, zb, y) => [x, zf, zb, y], L = [sec(.115, .13, -.2, 0), sec(.112, .125, -.2, .03), sec(.09, .1, -.19, .1), sec(.095, .12, -.19, .2), sec(.15, .21, -.2, .3), sec(.18, .245, -.2, .36), sec(.186, .25, -.2, .395), sec(.182, .246, -.2, .405)], n = S.hi ? 24 : 12, st = g.n;
    for (const [x, zf, zb, y] of L) for (let i = 0; i <= n; i++) { const t = i / n * TAU, s = sin(t), c = cos(t), zc = -.06; g.v(x * Math.sign(s) * Math.pow(abs(s), c < 0 ? .55 : 1), y, zc + (c > 0 ? (zf - zc) * c : (zc - zb) * -Math.pow(-c, .6)), 0, 0, 0); } for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < n; i++) { const a = st + j * (n + 1) + i, b = a + n + 1; g.q(a, a + 1, b + 1, b); } g.soft(st);
    const oval = (k, y0, h, b) => slab(g, Array.from({ length: n }, (_, i) => { const t = i / n * TAU, c = cos(t), s = sin(t); return [.187 * k * Math.sign(s) * Math.pow(abs(s), c < 0 ? .62 : 1) * -1, -(c > 0 ? .06 * -1 + .315 * c * k : -.06 + .13 * c * k)]; }), lying(y0, 0, 0), h, b); oval(1.02, .405, .016, .006); oval(1, .422, .02, .01);
    rbox(g, -.2, .4, -.25, .2, .76, -.09, .022, 2, { crown: [.004, 0, .008] }); rbox(g, -.21, .755, -.256, .21, .795, -.08, .014, 2); turn(g, [[.02, .795], [.02, .8], [.014, .804], [0, .804]], 12, { z: -.17 });
  });
  S.tray = () => S.part('tray', (g) => { const a = .45; for (const e of [-1, 1]) { rbox(g, e * a, 0, -a, e * (a - .05), .06, a, .012, 1, { stand: 1 }); rbox(g, -a, 0, e * a, a, .06, e * (a - .05), .012, 1, { stand: 1 }); } rbox(g, -a + .02, 0, -a + .02, a - .02, .034, a - .02, 0, 0, { stand: 1 }); });
  S.showerHead = () => S.part('shhead', (g) => { tube(g, curve([[0, 1.0, -.41], [0, 1.9, -.41], [0, 2.02, -.38], [0, 2.03, -.28], [0, 1.98, -.22]], 4), .011, 8); const st = g.n; turn(g, [[0, 0], [.075, 0, 1], [.085, .008], [.05, .03], [.018, .045], [0, .05]], 18); g.move(st, { rx: -.35, y: 1.94, z: -.2 }); rbox(g, -.12, 1.02, -.43, .12, 1.07, -.385, .014, 2); for (const e of [-1, 1]) { const s = g.n; turn(g, [[0, 0], [.026, 0, 1], [.026, .03], [.018, .036], [0, .036]], 12); g.move(s, { rz: -e * PI / 2, x: e * .12, y: 1.045, z: -.408 }); } tube(g, [[-.45, 1.975, .42], [.45, 1.975, .42]], .013, 8); });
  // ---- the gym
  S.treadmill = () => ({
    dark: S.part('tread', (g) => { rbox(g, -.38, .03, -.98, .38, .175, .92, .03, 2); for (const e of [-1, 1]) rbox(g, e * .4, .13, -.98, e * .3, .2, .74, .014, 1); const st = g.n; rbox(g, -.38, -.05, -.05, .38, .26, .05, .03, 2); g.move(st, { rx: -.3, y: 1.13, z: .66 }); rbox(g, -.3, .17, .7, .3, .33, .96, .06, 2); }),
    belt: S.part('treadb', (g) => rbox(g, -.3, .17, -.95, .3, .198, .72, .01, 1)),
    steel: S.part('treads', (g) => { for (const e of [-1, 1]) { beam(g, curve([[e * .37, .1, .82], [e * .37, .6, .75], [e * .37, 1.12, .67]], 3), .045, .07, .014); tube(g, curve([[e * .37, 1.0, .68], [e * .36, 1.02, .5], [e * .35, .98, .3], [e * .35, .94, .22]], 3), .017, 8); } tube(g, [[-.35, 1.03, .56], [.35, 1.03, .56]], .015, 8); }),
    screen: S.part('treadx', (g) => { rbox(g, -.3, -.02, -.054, .3, .22, -.05, 0, 0, { skip: [0, 1, 2, 3, 4] }); g.move(0, { rx: -.3, y: 1.13, z: .66 }); }),
  });
  S.spin = () => ({
    body: S.part('spinb', (g) => { for (const z of [-.45, .45]) beam(g, [[-.24, .035, z], [.24, .035, z]], .07, .05, .014, { side: [0, 1, 0] }); beam(g, [[0, .06, -.45], [0, .12, .45]], .06, .06, .014); beam(g, curve([[0, .08, -.05], [0, .5, -.16], [0, .86, -.24]], 3), .055, .06, .014); beam(g, curve([[0, .1, .2], [0, .55, .26], [0, 1.0, .22]], 3), .055, .06, .014); beam(g, [[0, .5, -.16], [0, .56, .26]], .045, .05, .012); }),
    seat: S.part('spins', (g) => { slab(g, [[-.03, .16], [-.05, .02], [-.115, -.08], [-.1, -.13], [0, -.145], [.1, -.13], [.115, -.08], [.05, .02], [.03, .16], [0, .175]].map((p) => [-p[0], p[1]]).reverse(), { o: [0, .89, -.25], u: [1, 0, 0], v: [0, 0, 1] }, -.05, 0); g.soft(0, .2); rbox(g, -.1, .87, -.36, .1, .93, -.17, .028, 2); rbox(g, -.04, .875, -.2, .04, .92, -.08, .02, 2); }),
    steel: S.part('spinm', (g) => { tube(g, curve([[-.2, 1.02, .3], [-.21, 1.06, .16], [-.1, 1.05, .2], [.1, 1.05, .2], [.21, 1.06, .16], [.2, 1.02, .3]], 4), .014, 8); tube(g, [[0, .95, .22], [0, 1.05, .2]], .02, 8); for (const e of [-1, 1]) { beam(g, [[e * .06, .42, .0], [e * .06, .42 + e * .17, .0]], .014, .026, .004); rbox(g, e * .065, .41 + e * .17, -.05, e * .15, .43 + e * .17, .05, .008, 1); } tube(g, [[-.07, .42, 0], [.07, .42, 0]], .025, 8); }),
    wheel: S.part('spinw', (g) => { turn(g, [[.06, -.012], [.2, -.014], [.24, -.022], [.258, -.02], [.262, 0], [.258, .02], [.24, .022], [.2, .014], [.06, .012]], 28); turn(g, [[0, -.03], [.05, -.03], [.055, -.02], [.055, .02], [.05, .03], [0, .03]], 14); g.move(0, { rz: PI / 2 }); g.move(0, { y: .36, z: .32 }); }),
  });
  S.plate = (r, t) => S.part(['plate', r, t].join(), (g) => { const H = t / 2; turn(g, [[.028, -H * .7], [.045, -H], [.06, -H], [.066, -H * .5], [r * .82, -H * .5], [r * .86, -H], [r * .97, -H], [r, -H * .7], [r, H * .7], [r * .97, H], [r * .86, H], [r * .82, H * .5], [.066, H * .5], [.06, H], [.045, H], [.028, H * .7], [.028, -H * .7]], 26); });
  S.dumbbell = () => S.part('dumb', (g) => { turn(g, [[.014, -.05], [.017, 0], [.014, .05]], 8); const was = S.hi; for (const e of [-1, 1]) { const st = g.n; S.hi = true; turn(g, [[0, 0], [.044, 0, 1], [.052, .008, 1], [.052, .052, 1], [.044, .06, 1], [0, .06]], 6); S.hi = was; g.move(st, { y: e > 0 ? .05 : -.11 }); } });
  // ---- the rest: a water cooler, a copier, a shop trolley, a pallet, a traffic of small things
  S.cooler = () => ({ body: S.part('coolb', (g) => { rbox(g, -.17, 0, -.17, .17, .97, .17, .022, 2, { stand: 1 }); rbox(g, -.12, .6, .16, .12, .84, .176, .01, 1); rbox(g, -.13, .56, .15, .13, .585, .26, .008, 1); turn(g, [[.12, .97], [.13, .98], [.12, 1.0], [.075, 1.01], [.07, 1.04]], 20); for (const e of [-1, 1]) rbox(g, e * .05 - .016, .76, .17, e * .05 + .016, .79, .225, .006, 1); }),
    bottle: S.part('coolw', (g) => turn(g, [[0, 1.02], [.045, 1.02], [.05, 1.06], [.13, 1.1], [.158, 1.14], [.16, 1.2], [.152, 1.215], [.16, 1.23], [.16, 1.3], [.152, 1.315], [.16, 1.33], [.16, 1.4], [.14, 1.436], [.08, 1.44], [0, 1.43]], 22)) });
  S.copier = () => ({ body: S.part('copyb', (g) => { rbox(g, -.48, .04, -.34, .48, .9, .33, .02, 2); for (let i = 0; i < 3; i++) { rbox(g, -.44, .1 + i * .15, .32, .44, .235 + i * .15, .345, .008, 1); } rbox(g, .3, .84, -.2, .5, .95, .3, .02, 2); { const st = g.n; rbox(g, -.26, -.012, 0, .26, .012, .24, .008, 1); g.move(st, { rx: .16, y: .56, z: .33 }); } for (const [x, z] of [[-.4, -.26], [.4, -.26], [-.4, .26], [.4, .26]]) turn(g, [[0, 0], [.03, .005], [.03, .045], [0, .045]], 10, { x, z }); }),
    dark: S.part('copyd', (g) => { rbox(g, -.46, .895, -.31, .28, .925, .29, .006, 1); rbox(g, -.45, .925, -.3, .27, 1.05, .27, .025, 2); for (let i = 0; i < 3; i++) rbox(g, -.08, .19 + i * .15, .343, .08, .205 + i * .15, .35, .003, 1); }), panel: S.part('copyp', (g) => { rbox(g, .32, .951, -.1, .48, .956, .16, 0, 0, { stand: 1 }); }) });
  S.trolley = () => ({
    basket: S.part('trolb', (g) => { const L = [[.24, .4, .36, -.4], [.29, 1, .45, -.5]], v = (e, y, f) => { const q = L[y]; return [e * q[0], q[1], f ? q[2] : q[3]]; }, th = .012; for (const s of [0, 1]) { const k = (p) => s ? [p[0] * .955, p[1] + (p[1] < .5 ? .02 : 0), p[2] * .96] : p, Q = (a, b, c, d) => { const n = norm(cross(sub(b, a), sub(c, a))), m = s ? [-n[0], -n[1], -n[2]] : n, i = [a, b, c, d].map((p) => g.v(...k(p), ...m)); if (s) g.q(i[0], i[3], i[2], i[1]); else g.q(...i); }; Q(v(-1, 0, 1), v(1, 0, 1), v(1, 1, 1), v(-1, 1, 1)); Q(v(1, 0, 0), v(-1, 0, 0), v(-1, 1, 0), v(1, 1, 0)); Q(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); Q(v(-1, 0, 0), v(-1, 0, 1), v(-1, 1, 1), v(-1, 1, 0)); Q(v(-1, 0, 0), v(1, 0, 0), v(1, 0, 1), v(-1, 0, 1)); } }),
    frame: S.part('trolf', (g) => { const y = 1.0; tube(g, [[-.29, y, .45], [.29, y, .45], [.29, y, -.5], [-.29, y, -.5]], .009, 6, { closed: true }); tube(g, [[-.24, .4, .36], [.24, .4, .36], [.24, .4, -.4], [-.24, .4, -.4]], .009, 6, { closed: true }); for (const e of [-1, 1]) { tube(g, curve([[e * .29, 1.02, -.52], [e * .27, .7, -.47], [e * .25, .22, -.43], [e * .24, .15, -.36], [e * .2, .15, .38]], 3), .012, 7); tube(g, [[e * .24, .4, .1], [e * .22, .15, .12]], .01, 6); } tube(g, [[-.22, .15, -.36], [.22, .15, -.36]], .01, 6); tube(g, [[-.2, .15, .36], [.2, .15, .36]], .01, 6); for (const [x, z] of [[-.24, -.4], [.24, -.4], [-.2, .36], [.2, .36]]) beam(g, [[x, .15, z], [x, .06, z]], .03, .02, .004); }),
    grip: S.part('trolg', (g) => { tube(g, [[-.3, 1.02, -.52], [.3, 1.02, -.52]], .019, 8); for (const [x, z] of [[-.24, -.4], [.24, -.4], [-.2, .36], [.2, .36]]) { const st = g.n; turn(g, [[0, -.012], [.042, -.012], [.048, -.006], [.048, .006], [.042, .012], [0, .012]], 12); g.move(st, { rz: PI / 2 }); g.move(st, { x, y: .048, z }); } }),
  });
  S.pallet = (w, d) => S.part(['pal', w, d].join(), (g) => { const n = Math.max(4, Math.round(d / .16)); for (let i = 0; i < n; i++) { const z = -d / 2 + (i + .5) * d / n; rbox(g, -w / 2, .115, z - d / n * .42, w / 2, .14, z + d / n * .42, .004, 1); } for (const x of [-w / 2 + .06, 0, w / 2 - .06]) { rbox(g, x - .05, .092, -d / 2, x + .05, .115, d / 2, .003, 1); for (const z of [-d / 2 + .07, 0, d / 2 - .07]) rbox(g, x - .05, .02, z - .07, x + .05, .092, z + .07, .004, 1); rbox(g, x - .05, 0, -d / 2, x + .05, .02, d / 2, .003, 1); } rbox(g, -w / 2 + .02, .02, -d / 2 + .03, w / 2 - .02, .09, d / 2 - .03, 0, 0); });
  S.bin = (r, h) => S.part(['bin', r, h].join(), (g) => turn(g, [[0, 0], [r * .8, 0, 1], [r * .82, .01], [r * .97, h - .03], [r * 1.03, h - .02], [r * 1.03, h - .004], [r, h], [r * .93, h - .004], [r * .9, h - .05], [r * .82, h * .3], [0, h * .28]], 22));
  // the box (x0 y0 z0 to x1 y1 z1) with softened edges. b stands on something: its bottom is not drawn
  // skip: faces something else is drawn for (they are left out, and the edges round them stay square to meet it)
  S.bevel = (b, r, stand, skip) => { const g = new Shape(), k = skip && skip.length ? .0015 : r; rbox(g, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, k, k > .02 ? 2 : 1, { stand, skip }); return finish(g); };
  S.rbox = rbox; S.turn = turn; S.tube = tube; S.beam = beam; S.slab = slab; S.curve = curve; S.front = front; S.lying = lying; S.roundRect = roundRect;
  // a pendant lamp's cord and cap (the globe hangs under it): y = 0 is the ceiling
  S.pendant = () => S.part('pend', (g) => { turn(g, [[.012, -.03], [.045, -.026], [.055, -.012], [.055, 0]], 14); tube(g, [[0, -.02, 0], [0, -.56, 0]], .007, 6); turn(g, [[.085, -.6], [.08, -.588], [.045, -.57], [.03, -.55], [.022, -.52], [.012, -.51], [0, -.51]], 16); });
  S.sconce = () => S.part('sconce', (g) => { slab(g, roundRect(-.055, -.13, .055, .09, .05, 5), front(.0), .014, .004); let st = g.n; turn(g, [[0, 0], [.03, 0, 1], [.032, .008], [.02, .02], [.01, .03], [0, .032]], 14); g.move(st, { rx: PI / 2, y: -.02, z: .012 }); tube(g, curve([[0, -.02, .02], [0, -.045, .08], [0, -.05, .14], [0, -.02, .17], [0, .02, .17]], 4), .0085, 7); turn(g, [[0, .005], [.018, .008], [.036, .024], [.038, .032], [.014, .032], [.014, .06], [0, .06]], 12, { z: .17 }); });
  S.candlestick = () => ({ stick: S.part('cstick', (g) => turn(g, [[0, 0], [.05, 0, 1], [.052, .007], [.034, .018], [.013, .03], [.011, .07], [.019, .08], [.011, .09], [.01, .13], [.022, .14], [.026, .15], [.012, .15], [0, .15]], 14)), wax: S.part('cwax', (g) => turn(g, [[.0115, .148], [.0115, .255], [.008, .259], [.0, .258]], 10)) });
  S.bench = (kind, w, d, soft) => ({
    top: S.part(['btop', w, d, soft].join(), (g) => { if (soft) rbox(g, -w / 2, .38, -d / 2, w / 2, .458, d / 2, .026, 2, { crown: [0, .008, 0] }); else { const n = d > .3 ? 3 : 2; for (let i = 0; i < n; i++) rbox(g, -w / 2, .415, -d / 2 + i * d / n + .004, w / 2, .46, -d / 2 + (i + 1) * d / n - .004, .009, 1); rbox(g, -w / 2 + .04, .38, -d / 2 + .03, w / 2 - .04, .418, d / 2 - .03, .003, 1); } }),
    leg: S.part(['bleg', kind, w, d].join(), (g) => { const q = four(w, d, .07, .05); for (const [x, z] of q) leg(g, kind, x, z, .38, .07); for (const e of [-1, 1]) if (kind === 'tube') tube(g, [[e * (w / 2 - .085), .12, -d / 2 + .085], [e * (w / 2 - .085), .12, d / 2 - .085]], .014, 6); else rbox(g, e * (w / 2 - .085) - .014, .3, -d / 2 + .08, e * (w / 2 - .085) + .014, .38, d / 2 - .08, .003, 1); if (kind === 'tube') tube(g, [[-w / 2 + .085, .12, 0], [w / 2 - .085, .12, 0]], .014, 6); }),
  });
  // a line with a little sag, and what hangs on it
  S.cord = (L) => S.part('cord' + L, (g) => tube(g, Array.from({ length: 9 }, (_, i) => [(i / 8 - .5) * L, 0, 0]), .006, 5));
  S.hung = (w, h) => S.part(['hung', w.toFixed(3), h.toFixed(3)].join(), (g) => { g.own = true; const n = S.hi ? max(8, Math.round(w / .08)) : 5, m = S.hi ? 6 : 3; for (const s of [1, -1]) { const st = g.n; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m, a = (1 - v), z = (.012 * sin(u * 11 + w * 7) + .008 * sin(u * 23 + 2)) * a * (.4 + a) + s * lerp(.022, .008, v); g.v((u - .5) * w, -h * a + (j === m ? .009 : 0) - .006 * a * sin(u * 9), z, 0, 0, s, s > 0 ? u : 1 - u, v); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = st + i * (m + 1) + j, b = a + m + 1; if (s > 0) g.q(a, b, b + 1, a + 1); else g.q(a, a + 1, b + 1, b); } g.soft(st); } const e = g.n, T = [[-w / 2, .009, .008], [w / 2, .009, .008], [w / 2, .009, -.008], [-w / 2, .009, -.008]].map((p, i) => g.v(p[0], p[1], p[2], 0, 1, 0, i === 1 || i === 2 ? 1 : 0, 1)); g.q(...T); });
  S.pegs = (w) => S.part('pegs' + w.toFixed(2), (g) => { for (const e of [-1, 1]) for (const s of [-1, 1]) rbox(g, e * (w / 2 - .06) - .006, -.045, s * .003, e * (w / 2 - .06) + .006, .025, s * .016, .002, 1); });
  S.screenStand = () => S.part('sstand', (g) => { rbox(g, -.16, 0, -.1, .16, .018, .1, .007, 1); rbox(g, -.04, .01, -.02, .04, .12, .01, .006, 1); });
  // a cupboard's two doors and their knobs (under a basin): w x h, their backs at z = 0
  S.doors = (w, h) => ({ door: S.part(['bdoor', w, h].join(), (g) => { for (const e of [-1, 1]) { const a = e < 0 ? -w / 2 + .02 : .004, b = e < 0 ? -.004 : w / 2 - .02; rbox(g, a, .09, -.002, b, h - .03, .016, .005, 1); rbox(g, a + .05, .14, .012, b - .05, h - .08, .022, .005, 1); } }), knob: S.part(['bknob', w, h].join(), (g) => { for (const e of [-1, 1]) { const st = g.n; turn(g, [[.006, 0], [.006, .012], [.014, .018], [.014, .026], [0, .03]], 10); g.move(st, { rx: PI / 2 }); g.move(st, { x: e * .035, y: h * .62, z: .016 }); } }) });
  // a gym bench, a weights rack's bars and posts
  S.gymBench = () => ({ pad: S.part('gbpad', (g) => { rbox(g, -.155, .4, -.6, .155, .482, .12, .03, 2, { crown: [0, .008, 0] }); rbox(g, -.155, .4, .14, .155, .482, .6, .03, 2, { crown: [0, .008, 0] }); }), leg: S.part('gbleg', (g) => { beam(g, [[0, .375, -.55], [0, .375, .55]], .07, .05, .01); for (const z of [-.47, .46]) { beam(g, [[0, .03, z], [0, .38, z]], .06, .06, .01); beam(g, [[-.3, .025, z], [.3, .025, z]], .07, .05, .012, { side: [0, 0, 1] }); for (const e of [-1, 1]) rbox(g, e * .3 - .012, 0, z - .04, e * .3 + .012, .055, z + .04, .006, 1); } }) });
  S.barbell = (w) => S.part('bar' + w, (g) => { tube(g, [[-w / 2, 0, 0], [w / 2, 0, 0]], .014, 8); for (const e of [-1, 1]) tube(g, [[e * (w / 2 - .22), 0, 0], [e * w / 2, 0, 0]], .024, 10); });

  // ---------- pieces that belong to one map ----------
  // the manor: a globe's stand (the globe is .3 across the middle, 1.05 up), a fountain, a three-armed candlestick, a gramophone, a birdcage, a coat stand
  S.globeStand = () => ({
    wood: S.part('gstand', (g) => { for (let k = 0; k < 3; k++) { const t = k / 3 * TAU + .4, c = cos(t), n = sin(t); beam(g, curve([[c * .3, 0, n * .3], [c * .25, .05, n * .25], [c * .1, .22, n * .1], [c * .07, .42, n * .07]], 2), .042, .036, .008); } turn(g, [[0, .26], [.05, .27], [.065, .33], [.045, .4], [.06, .47], [.03, .55], [.045, .62], [.02, .69], [0, .7]], 14); ringOf(g, .345, 1.05, [[-.022, -.018], [.022, -.018], [.022, .014], [-.022, .014]], 28); for (let k = 0; k < 4; k++) { const t = k / 4 * TAU + .4, c = cos(t), n = sin(t); tube(g, curve([[c * .04, .5, n * .04], [c * .24, .6, n * .24], [c * .345, .8, n * .345], [c * .35, 1.04, n * .35]], 2), .013, 6); } }),
    brass: S.part('gbrass', (g) => { const c = []; for (let i = 0; i < 28; i++) { const t = i / 28 * TAU; c.push([sin(t) * .318 * cos(.4), 1.05 + cos(t) * .318, sin(t) * .318 * sin(.4)]); } sweep(g, c, barSec(.008, .026, .003), { closed: true, side: [-sin(.4), 0, cos(.4)] }); for (const e of [1, -1]) turn(g, [[0, 1.05 + e * .335], [.012, 1.05 + e * .32], [.01, 1.05 + e * .298], [0, 1.05 + e * .295]].sort((a, b) => a[1] - b[1]), 8); }),
  });
  // a square or shaped section carried round a circle of radius r at height y
  function ringOf(g, r, y, sec, n) { const p = [...sec, sec[0]].map((q) => [r + q[0], y + q[1], 1]); turn(g, p, n); return g; }
  S.fountain = () => S.part('fountain', (g) => {
    turn(g, [[0, 0], [1.27, 0, 1], [1.27, .05, 1], [1.2, .07], [1.17, .12], [1.13, .3], [1.15, .4], [1.24, .43], [1.26, .47], [1.24, .5], [1.05, .505], [1.02, .48], [1.01, .3], [0, .3]], 40);
    turn(g, [[.34, .3], [.34, .52], [.26, .55], [.2, .62], [.15, .75], [.13, .95], [.17, 1.08], [.23, 1.12], [.2, 1.17], [.14, 1.21], [.16, 1.27], [.34, 1.34], [.53, 1.44], [.57, 1.5], [.55, 1.52], [.5, 1.5], [.3, 1.41], [0, 1.4]], 28);
    for (let k = 0; k < 16; k++) { const t = k / 16 * TAU, st = g.n; pillow(g, .3, .2, .05, { n: 5 }); g.move(st, { x: sin(t) * 1.145, y: .24, z: cos(t) * 1.145, ry: t }); } turn(g, [[0, 1.4], [.05, 1.4], [.04, 1.5], [.06, 1.56], [.03, 1.6], [0, 1.61]], 12);
  });
  S.candelabra = () => ({
    metal: S.part('cdmetal', (g) => { turn(g, [[0, 0], [.09, 0, 1], [.092, .012], [.06, .028], [.022, .05], [.018, .12], [.032, .15], [.018, .18], [.014, .28], [.024, .31], [.013, .34], [.028, .36], [.03, .372], [.013, .372], [0, .37]], 16); for (const e of [-1, 1]) { tube(g, curve([[0, .22, 0], [e * .06, .19, 0], [e * .13, .22, 0], [e * .16, .3, 0], [e * .16, .35, 0]], 3), .008, 6); turn(g, [[0, .345], [.012, .345], [.028, .358], [.03, .37], [.013, .37], [0, .37]], 14, { x: e * .16 }); } }),
    wax: S.part('cdwax', (g) => { for (const x of [-.16, 0, .16]) turn(g, [[.0125, .365], [.0125, .55], [.009, .557], [0, .555]], 10, { x }); }),
  });
  S.gramophone = () => ({
    wood: S.part('gmwood', (g) => { rbox(g, -.19, 0, -.19, .19, .025, .19, .006, 1, { stand: 1 }); rbox(g, -.17, .025, -.17, .17, .125, .17, .006, 1); rbox(g, -.18, .125, -.18, .18, .143, .18, .006, 1); }),
    disc: S.part('gmdisc', (g) => { turn(g, [[0, .143], [.145, .143, 1], [.145, .152], [.05, .153], [0, .154]], 26); }),
    horn: S.part('gmhorn', (g) => { const st = g.n; turn(g, [[.012, 0], [.018, .08], [.034, .17], [.066, .26], [.12, .34], [.2, .395], [.225, .4], [.228, .394], [.2, .385], [.12, .325], [.064, .245], [.03, .16], [.01, .06]], 22); g.bend(st, (p) => { const t = Math.atan2(p[2], p[0]), r = Math.hypot(p[0], p[2]), k = 1 + .06 * smooth(.08, .2, r) * cos(t * 9); p[0] *= k; p[2] *= k; }); g.move(st, { rx: -.95, x: -.03, y: .32, z: .02, order: 'XYZ' }); tube(g, curve([[0, .15, -.13], [0, .24, -.17], [-.02, .33, -.08], [-.03, .322, .025]], 3), .012, 7); tube(g, curve([[0, .24, -.16], [.05, .2, -.1], [.07, .165, -.03]], 2), .008, 6); tube(g, [[.17, .075, 0], [.215, .075, 0], [.215, .03, 0]], .007, 5); }),
  });
  S.birdcage = () => S.part('birdcage', (g) => {
    turn(g, [[0, 0], [.2, 0, 1], [.2, .015], [.1, .04], [.03, .07], [.022, .2], [.035, .24], [.022, .28], [.02, 1.1], [.04, 1.16], [.03, 1.2], [.1, 1.26], [.255, 1.275, 1], [.262, 1.29], [.262, 1.32], [.25, 1.33, 1], [0, 1.33]], 20);
    const n = S.hi ? 18 : 8; for (let k = 0; k < n; k++) { const t = k / n * TAU, c = cos(t), s = sin(t); tube(g, curve([[c * .25, 1.32, s * .25], [c * .25, 1.74, s * .25], [c * .215, 1.86, s * .215], [c * .12, 1.94, s * .12], [c * .015, 1.965, s * .015]], 2), .0042, 4, { caps: 0 }); }
    for (const [r, y] of [[.25, 1.5], [.25, 1.74]]) ringOf(g, r, y, [[-.005, -.006], [.006, -.006], [.006, .006], [-.005, .006]], 24); turn(g, [[0, 1.95], [.025, 1.955], [.03, 1.97], [.012, 1.985], [0, 1.99]], 10);
  });
  S.coatStand = () => S.part('coatstand', (g) => { turn(g, [[0, .1], [.03, .1], [.034, .2], [.022, .28], [.026, .7], [.034, .74], [.022, .78], [.02, 1.6], [.034, 1.64], [.024, 1.7], [.036, 1.76], [.018, 1.8], [0, 1.82]], 12); for (let k = 0; k < 4; k++) { const t = k / 4 * TAU, c = cos(t), s = sin(t); tube(g, curve([[c * .02, .16, s * .02], [c * .13, .12, s * .13], [c * .2, .04, s * .2], [c * .25, .012, s * .25]], 2), .014, 6); tube(g, curve([[c * .02, 1.62, s * .02], [c * .1, 1.6, s * .1], [c * .17, 1.66, s * .17], [c * .19, 1.74, s * .19]], 3), .011, 6); turn(g, [[0, 1.725], [.018, 1.735], [.02, 1.75], [0, 1.765]], 8, { x: c * .19, z: s * .19 }); } });
  // a plate, a cup, a teapot (its spout to +x)
  S.dish = (r) => S.part('dish' + r, (g) => turn(g, [[0, 0], [r * .55, 0, 1], [r * .58, .006], [r * .94, .018], [r, .022], [r * .98, .026], [r * .62, .012], [0, .011]], 22));
  S.cup = (h) => S.part('cup' + h, (g) => { h = h || .1; turn(g, [[0, 0], [h * .32, 0, 1], [h * .36, h * .1], [h * .44, h * .5], [h * .46, h], [h * .42, h], [h * .38, h * .35], [0, h * .25]], 14); tube(g, curve([[h * .42, h * .82, 0], [h * .72, h * .8, 0], [h * .74, h * .42, 0], [h * .4, h * .28, 0]], 3), h * .055, 6); });
  S.teapot = () => S.part('teapot', (g) => { turn(g, [[0, 0], [.055, 0, 1], [.058, .008], [.09, .035], [.1, .068], [.085, .105], [.05, .125], [.05, .13], [.045, .14], [.012, .15], [.014, .162], [0, .17]], 20); tube(g, curve([[.075, .05, 0], [.125, .065, 0], [.145, .1, 0], [.165, .12, 0]], 2), .016, 7, { size: (t) => [lerp(1.3, .7, t), lerp(1.3, .7, t)] }); tube(g, curve([[-.062, .115, 0], [-.05, .19, 0], [0, .215, 0], [.05, .19, 0], [.062, .115, 0]], 3), .0065, 6); });
  // the museum: a rope post, a suit of armour (one arm holding a pole), a portrait bust
  S.ropePost = () => S.part('ropepost', (g) => turn(g, [[0, 0], [.14, 0, 1], [.142, .012], [.12, .025], [.05, .045], [.028, .075], [.026, .72], [.036, .735], [.038, .76], [.028, .775], [.026, .85], [.036, .865], [.03, .88], [.046, .905], [.052, .935], [.04, .97], [0, .985]], 16));
  S.rope = (L) => S.part('rope' + L, (g) => { const p = [], n = 8; for (let i = 0; i <= n; i++) { const u = i / n - .5; p.push([u * L, .8 - (.25 - u * u) * .5, 0]); } tube(g, p, .017, 7); });
  S.armour = () => S.part('armour', (g) => {
    for (const e of [-1, 1]) { const x = e * .1;
      let st = g.n; rbox(g, x - .05, .06, -.09, x + .05, .13, .16, .03, 2); g.bend(st, (p) => { p[0] += (p[0] - x) * -.35 * smooth(.02, .16, p[2]); if (p[2] > .02) p[1] -= .035 * smooth(.02, .16, p[2]) * smooth(.06, .13, p[1]); });
      turn(g, [[.042, .1], [.058, .13], [.05, .17], [.068, .34], [.072, .4], [.056, .47], [.055, .5]], 14, { x }); st = g.n; pillow(g, .13, .13, .075, { n: 7 }); g.move(st, { x, y: .52, z: .04 }); turn(g, [[.054, .5], [.064, .53], [.076, .64], [.09, .8], [.094, .86], [.06, .87]], 14, { x });
      st = g.n; turn(g, [[.085, 0], [.105, .03], [.108, .07], [.09, .11], [.055, .14], [0, .15]], 14, { sz: .92 }); g.move(st, { x: e * .235, y: 1.34, rz: -e * .32 }); st = g.n; turn(g, [[.09, 0], [.106, .02], [.102, .05], [.08, .06]], 14, { sz: .92 }); g.move(st, { x: e * .25, y: 1.3, rz: -e * .28 });
      const el = e > 0 ? [.36, 1.1, .06] : [-.31, 1.1, -.03], ha = e > 0 ? [.38, 1.16, .28] : [-.33, .86, .06], sh = [e * .25, 1.36, 0];
      tube(g, [sh, el], .052, 12, { size: (t) => [lerp(1.05, .88, t), lerp(1.05, .88, t)] }); st = g.n; turn(g, [[0, -.06], [.04, -.05], [.062, 0], [.04, .05], [0, .06]], 12); g.move(st, { x: el[0], y: el[1], z: el[2] }); tube(g, [el, ha], .05, 12, { size: (t) => [lerp(.86, 1.12, t), lerp(.86, 1.12, t)] }); st = g.n; pillow(g, .1, .12, .085, { n: 6 }); g.move(st, { x: ha[0], y: ha[1] - (e > 0 ? 0 : .06), z: ha[2] + (e > 0 ? .03 : .01), ry: e * .4 });
    }
    let st = g.n; turn(g, [[.135, .8], [.19, .83], [.175, .87, 1], [.18, .87], [.165, .92, 1], [.17, .92], [.15, .97], [.148, 1.0], [.165, 1.08], [.2, 1.2], [.212, 1.3], [.19, 1.38], [.12, 1.44], [.07, 1.46]], 24, { sz: .78 }); g.bend(st, (p) => { if (p[2] > 0) p[2] += .028 * Math.exp(-p[0] * p[0] / .004) * smooth(.95, 1.12, p[1]) * (1 - smooth(1.3, 1.42, p[1])); });
    turn(g, [[.085, 1.43], [.09, 1.46], [.07, 1.49], [.066, 1.52], [.09, 1.54]], 16);
    st = g.n; turn(g, [[.085, 1.53], [.108, 1.56], [.118, 1.64], [.118, 1.7], [.1, 1.775], [.055, 1.82], [0, 1.835]], 20, { sz: 1.12 }); g.bend(st, (p) => { if (p[2] > 0) p[2] += .03 * Math.exp(-p[0] * p[0] / .0025) * (1 - abs(p[1] - 1.62) / .14 > 0 ? 1 - abs(p[1] - 1.62) / .14 : 0); if (abs(p[0]) < .012) p[1] += .012 * smooth(1.72, 1.82, p[1]); });
  });
  // the dark slits of its visor, and what it holds
  S.armourDark = () => S.part('armourdark', (g) => { for (const e of [-1, 1]) { const st = g.n; rbox(g, -.036, -.006, -.004, .036, .006, .006, .003, 1); g.move(st, { x: e * .047, y: 1.69, z: .124, ry: e * .42 }); for (let i = 0; i < 3; i++) { const s2 = g.n; rbox(g, -.004, -.016, -.003, .004, .016, .004, .002, 1); g.move(s2, { x: e * (.03 + i * .022), y: 1.6, z: .131 - i * .012, ry: e * (.35 + i * .2) }); } } });
  S.halberd = () => ({ pole: S.part('halbpole', (g) => { tube(g, [[0, .06, 0], [0, 1.75, 0]], .014, 8); }), head: S.part('halbhead', (g) => { turn(g, [[.018, 1.66], [.022, 1.7], [.02, 1.76], [.012, 1.8], [.016, 1.84], [.0, 2.02]], 8); slab(g, [[.012, 1.66], [.13, 1.6], [.16, 1.72], [.13, 1.84], [.012, 1.78]], front(-.006), .012, .005); slab(g, [[-.012, 1.77], [-.1, 1.74], [-.012, 1.7]], front(-.005), .01, .004); }) });
  // a carved head and shoulders, standing on y = 0: v 0 to 2 are different people
  S.bust = (v) => S.part('bust' + v, (g) => {
    turn(g, [[0, 0], [.1, 0, 1], [.1, .018], [.06, .035], [.05, .06], [.066, .075], [0, .078]], 20);
    let st = g.n; turn(g, [[.05, .07], [.1, .1], [.15, .15], [.172, .2], [.165, .235], [.12, .262], [.07, .28], [.058, .3], [.056, .36]], 26, { sz: .62 }); g.bend(st, (p) => { if (p[1] < .26 && p[2] > 0) p[2] += .02 * smooth(.08, .18, p[1]) * (1 - smooth(.2, .26, p[1])); if (p[1] > .27) p[2] *= 1.5; });
    // the head: a ball pulled into a face (its points closest together at the front), with waved hair, turned a little to one side
    st = g.n; const n = S.hi ? 34 : 14, m = S.hi ? 30 : 12, bump = (x, y, cx, cy, w, h) => Math.exp(-((x - cx) ** 2) / (w * w) - ((y - cy) ** 2) / (h * h));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
      const a = i / m * PI, b = PI + j / n * TAU, t = b - .6 * sin(b), ny = cos(a), r = sin(a), s = sin(t), c = cos(t), y = ny * .142, jaw = ny < 0 ? 1 + ny * .34 : 1; let x = r * s * .1 * jaw, z = r * c * .118 * (c < 0 ? 1.08 : 1);
      if (c > 0) for (const [cx, cy, w, h, k] of [[0, -.018, .011, .03, .03], [0, -.034, .02, .011, .012], [0, .03, .05, .011, .012], [.034, .008, .017, .013, -.016], [-.034, .008, .017, .013, -.016], [.034, .006, .01, .007, .008], [-.034, .006, .01, .007, .008], [.046, -.022, .02, .018, .006], [-.046, -.022, .02, .018, .006], [0, -.062, .022, .006, .009], [0, -.069, .024, .003, -.006], [0, -.077, .018, .006, .009], [0, -.105, .024, .016, .014]]) z += k * c * bump(x, y, cx, cy, w, h);
      const line = v === 2 ? .085 : .06, down = c < .25 ? smooth(.25, -.2, c) * .16 : 0, hair = smooth(line - .009 - down, line + .003 - down, y), wave = sin(t * 9 + y * 55 + v * 2) * sin(y * 90 + t * 3);
      const k = hair * (.016 + .006 * wave); x += s * r * k; z += c * r * k; g.v(x, .442 + y + hair * ny * .014, z + .006, 0, 0, 0);
    }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = st + i * (n + 1) + j; g.q(a, a + n + 1, a + n + 2, a + 1); } g.soft(st); for (const e of [-1, 1]) { const q = g.n; pillow(g, .028, .055, .02, { n: 5 }); g.move(q, { x: e * .102, y: .44, z: -.004, ry: e * 1.25 }); }
    if (v === 1) { const q = g.n; turn(g, [[0, -.035], [.03, -.025], [.042, 0], [.03, .028], [0, .036]], 12); g.move(q, { y: .5, z: -.135 }); } g.move(st, { ry: v === 1 ? -.25 : .2 });
  });
  // the inn's garden: a stone lantern (its lit box is the map's own), rocks, clumps of leaves, bamboo, a paper lantern, a paper parasol
  S.stoneLantern = () => S.part('slantern', (g) => {
    const hex = (r, h0, h1, o) => { const st = g.n; turn(g, [[0, h0], [r, h0, 1], [r * (o || 1), h1, 1], [0, h1]], 6); return st; }, was = S.hi; S.hi = true;
    hex(.4, 0, .12); hex(.34, .12, .2, .8); turn(g, [[.15, .2], [.14, .24], [.115, .3], [.112, .54, 1], [.13, .55], [.13, .6, 1], [.112, .61], [.112, .8], [.14, .86]], 14); hex(.26, .84, .9, 1.25); hex(.33, .9, .955);
    // the roof: four slopes that lift at the corners
    const st = g.n, n = 6; for (let f = 0; f < 4; f++) { const b = g.n; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const v = j / n, u = i / n * 2 - 1, w = lerp(.45, .07, Math.pow(v, .85)), y = 1.37 + .3 * Math.pow(v, 1.5) + .075 * Math.pow(abs(u), 3) * Math.pow(1 - v, 2), p = [u * w, y, w], c = [1, 0, -1, 0][f], s = [0, 1, 0, -1][f]; g.v(p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c, 0, 0, 0); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = b + i * (n + 1) + j; g.q(a, a + n + 1, a + n + 2, a + 1); } const q = g.n; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, c = [1, 0, -1, 0][f], s = [0, 1, 0, -1][f], y = 1.37 + .075 * Math.pow(abs(u), 3); for (const [w, yy] of [[.45, y], [.44, y - .055], [.26, 1.33]]) g.v(u * w * c + w * s, yy, -u * w * s + w * c, 0, 0, 0); } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = q + i * 3 + j; g.q(a, a + 1, a + 4, a + 3); } }
    g.soft(st); turn(g, [[.09, 1.66], [.1, 1.69], [.06, 1.71], [.05, 1.73], [.085, 1.78], [.08, 1.83], [.03, 1.88], [0, 1.9]], 14); S.hi = was;
  });
  S.rock = (v) => S.part('rock' + v, (g) => {
    // a ball cut by a handful of planes, then roughened: flat faces and worn edges
    const r = rand(331 + v * 17), cuts = []; for (let i = 0; i < 11; i++) { const d = onBall(i, 11, r() * 2); cuts.push([d[0], d[1], d[2], .72 + r() * .2]); } const n = S.hi ? 26 : 12, m = S.hi ? 16 : 8, st = g.n;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = i / m * PI, t = (j % n) / n * TAU, d = [sin(a) * sin(t), cos(a), sin(a) * cos(t)]; let k = 1; for (const c of cuts) { const q = dot(d, c); if (q > .05) k = min(k, c[3] / q); } k = min(k, 1.02) + .018 * sin(d[0] * 9 + v) * cos(d[2] * 11 + d[1] * 7); g.v(d[0] * k, d[1] * k, d[2] * k, 0, 0, 0); }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = st + i * (n + 1) + j; g.q(a, a + n + 1, a + n + 2, a + 1); } g.soft(st);
  });
  // a ball of leaves half a metre out from its middle; kind: broad, or needle (pines, flatter)
  S.clump = (v, kind) => S.part('clump' + v + kind, (g) => { const rnd = rand(571 + v * 31), N = S.hi ? 1 : .5, r = [.44, .42, .44]; heart(g, [0, 0, 0], [.36, .35, .36], rnd, 6); if (kind === 'needle') leafBall(g, [0, 0, 0], r, Math.round(150 * N), .24, .05 / Math.sqrt(N), rnd, .5); else leafBall(g, [0, 0, 0], r, Math.round(130 * N), .17 / Math.sqrt(N), .11 / Math.sqrt(N), rnd, .05); });
  S.bough = (h, r, v) => S.part(['bough', h, r, v].join(), (g) => { g.grain = 1; const w = rand(41 + v); tube(g, curve([[0, 0, 0], [.05 + w() * .06, h * .3, .03], [-.05, h * .62, -.04], [.02, h, .02]], 3), r, 8, { size: (t) => [lerp(1.2, .55, t) + .35 * Math.exp(-t * 14), lerp(1.2, .55, t) + .35 * Math.exp(-t * 14)] }); for (const [a, y, l] of [[.6, .55, .62], [2.7, .62, .6], [4.6, .72, .5]]) tube(g, curve([[0, h * y, 0], [cos(a) * l * .5, h * y + l * .4, sin(a) * l * .5], [cos(a) * l, h * y + l * .85, sin(a) * l]], 2), r * .5, 6, { size: (t) => [lerp(1, .45, t), lerp(1, .45, t)] }); });
  // a cane of bamboo h tall, with its rings, and the sprays of thin leaves near the top (their own shape)
  S.cane = (h) => S.part('cane' + h, (g) => { const p = [[.045, 0]], n = Math.round(h / (S.hi ? .3 : .6)); for (let i = 0; i < n; i++) { const y = i / n * h, y2 = (i + 1) / n * h, r = lerp(.043, .02, (i + 1) / n); p.push([r, y2 - .022], [r * 1.22, y2 - .012], [r * .94, y2]); } p.push([0, h]); turn(g, p, 8); });
  S.spray = (v) => S.part('spray' + v, (g) => { const rnd = rand(811 + v * 7), n = S.hi ? 20 : 8; for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.4, y = -1.25 + t * 1.35, l = (.18 + rnd() * .22) * (1.15 - t * .5), e = [cos(a) * l, y + l * .5, sin(a) * l]; tube(g, [[0, y, 0], e], .004, 4, { caps: 0 }); for (let j = 0; j < 4; j++) { const b = a + (j - 1.5) * .75, q = .55 + .45 * (j % 2); leaf(g, [e[0] * q, y + (e[1] - y) * q, e[2] * q], [cos(b), .1 - rnd() * .55, sin(b)], .2 + rnd() * .12, .05 * (S.hi ? 1 : 1.6), .45, rnd); } } });
  S.paperLantern = () => ({ paper: S.part('plantern', (g) => { const p = [], n = S.hi ? 11 : 5; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), y = lerp(-.31, .31, t), r = .24 * Math.sqrt(max(0, 1 - Math.pow(y / .345, 2) * .9)); p.push([r * (i % 2 ? 1 : .965), y]); } turn(g, p, 20, { own: true }); }), cap: S.part('plcap', (g) => { for (const e of [-1, 1]) turn(g, [[0, e * .33 - .025], [.115, e * .33 - .025, 1], [.12, e * .33], [.115, e * .33 + .025, 1], [0, e * .33 + .025]], 16); tube(g, [[0, .34, 0], [0, .46, 0]], .006, 5); turn(g, [[0, -.5], [.012, -.5], [.02, -.4], [.008, -.36], [0, -.35]], 8); }) });
  S.parasol = () => ({ paper: S.part('parasol', (g) => { const n = 32; turn(g, [[1.16, -.2], [1.15, -.19], [.6, .055], [.05, .22], [.0, .225]], n, { own: true }); turn(g, [[.0, .205], [.6, .035], [1.14, -.205], [1.16, -.2]], n, { own: true }); }), ribs: S.part('parribs', (g) => { for (let k = 0; k < 16; k++) { const t = k / 16 * TAU, c = cos(t), s = sin(t); tube(g, [[c * .03, .19, s * .03], [c * .6, .02, s * .6], [c * 1.15, -.215, s * 1.15]], .007, 4); if (k % 2) tube(g, [[c * .03, -.2, s * .03], [c * .55, .02, s * .55]], .005, 4); } turn(g, [[0, .2], [.05, .21], [.05, .235], [.02, .26], [.02, .32], [0, .325]], 10); turn(g, [[.022, -.24], [.045, -.23], [.045, -.18], [.022, -.17]], 10); tube(g, [[0, -2.1, 0], [0, .22, 0]], .021, 8); }) });
  // an arcade cabinet w x h x d, its front at +z: the picture runs up the whole front as it always did, but over a shape 
  S.arcade = (w, h, d) => {
    const F = d / 2, L = [[0, F - .05], [h * .07, F - .05], [h * .075, F - .02], [h * .4, F - .02], [h * .455, F], [h * .5, F - .16], [h * .53, F - .2], [h * .8, F - .3], [h * .815, F - .05], [h * .83, F - .03], [h * .97, F - .03], [h, F - .08]];
    return { front: S.part(['arcf', w, h, d].join(), (g) => { g.own = true; const k = w / 2 - .03; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], n = norm([0, -(b[1] - a[1]), b[0] - a[0]]), s = g.n; for (const [p, x, u] of [[a, -k, 0], [a, k, 1], [b, k, 1], [b, -k, 0]]) g.v(x, p[0], p[1], 0, n[1], n[2], .04 + u * .92, p[0] / h); g.q(s, s + 1, s + 2, s + 3); } }),
      side: S.part(['arcs', w, h, d].join(), (g) => { const out = [[-F, 0], [F - .02, 0], [F - .02, h * .06], [F + .01, h * .08], [F + .01, h * .4], [F + .035, h * .455], [F + .02, h * .48], [F - .1, h * .52], [F - .16, h * .58], [F - .22, h * .78], [F - .02, h * .82], [F + .0, h * .85], [F, h * .985], [F - .05, h + .015], [-F, h + .015]]; for (const x of [-w / 2, w / 2 - .03]) slab(g, out.map((p) => [-p[0], p[1]]).reverse().map((p) => [p[0], p[1]]), { o: [x + .03, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, -.03, .004, .004); rbox(g, -w / 2 + .03, 0, -F, w / 2 - .03, h, -F + .03, 0, 0); rbox(g, -w / 2 + .03, h - .02, -F, w / 2 - .03, h, F - .08, 0, 0); }),
      screen: S.part(['arcg', w, h, d].join(), (g) => { g.own = true; const y0 = h * .55, y1 = h * .785, at = (y) => lerp(F - .2, F - .3, (y / h - .53) / .27) + .012, k = w * .36, n = norm([0, .1, h * .27]), z0 = at(y0), z1 = at(y1), a = [g.v(-k, y0, z0, 0, n[1], n[2], 0, 0), g.v(k, y0, z0, 0, n[1], n[2], 1, 0), g.v(k, y1, z1, 0, n[1], n[2], 1, 1), g.v(-k, y1, z1, 0, n[1], n[2], 0, 1)]; g.q(a[0], a[1], a[2], a[3]); }),
      bits: S.part(['arcb', w, h, d].join(), (g) => { const y = h * .478, z = F - .08; for (const e of [-1, 1]) { const x = e * w * .2; tube(g, [[x, y - .01, z], [x, y + .055, z + .012]], .008, 6); turn(g, [[0, .055], [.017, .062], [.022, .075], [.017, .09], [0, .096]], 10, { x, y, z: z + .012 }); for (let i = 0; i < 3; i++) turn(g, [[.014, -.004], [.014, .012], [0, .014]], 8, { x: x + .07 + i * .036, y: y + (i % 2) * .002, z: z + .02 - i * .012 }); } rbox(g, -.09, h * .16, F - .024, .09, h * .29, F - .008, .006, 1); for (const e of [-.045, .045]) rbox(g, e - .008, h * .22, F - .012, e + .008, h * .26, F - .002, .002, 1); }) };
  };
  // the snooker table's lamp shade is a shape of its own; a hanging lamp's shade, seen from inside too
  S.cone2 = (r1, r2, h) => S.part(['cone2', r1, r2, h].join(), (g) => { const H = h / 2; turn(g, [[r2, -H], [r2 * 1.01, -H + .008], [lerp(r2, r1, .5) * 1.06, 0], [r1 * 1.05, H - .02], [r1, H], [.02, H + .012], [0, H + .012]], 22); turn(g, [[0, H - .01], [r1 * .95, H - .012], [lerp(r2, r1, .5) * 1.02, -.004], [r2 * .97, -H + .004], [r2, -H]], 22); });
  // a bicycle leaning on nothing much: its wheels .45 either side of the middle, front wheel at +x; and a pram, 60 cm square
  S.bicycle = () => ({
    frame: S.part('bkframe', (g) => { const r = .016, bb = [-.03, .3, 0], seat = [-.17, .74, 0], head = [.3, .74, 0], low = [.33, .62, 0], rear = [-.45, .35, 0]; for (const [a, b, k] of [[bb, seat, 1], [seat, head, 1], [bb, low, 1.15], [[.285, .8, 0], low, 1.2]]) tube(g, [a, b], r * k, 8); for (const e of [-.045, .045]) { tube(g, [bb, [rear[0], rear[1], e]], .009, 6); tube(g, [[seat[0], seat[1] - .04, 0], [rear[0], rear[1], e]], .009, 6); tube(g, curve([[.335, .61, e * .8], [.36, .5, e], [.45, .35, e]], 2), .011, 6); } for (const x of [-.45, .45]) { const p = []; for (let i = 0; i < 11; i++) { const t = (i / 10 - .5) * 2.3 - (x > 0 ? -.35 : .35); p.push([x + sin(t) * .355, .35 + cos(t) * .355, 0]); } sweep(g, p, barSec(.05, .006, .002), { side: [0, 0, 1] }); } }),
    black: S.part('bkblack', (g) => { for (const x of [-.45, .45]) { const p = []; for (let i = 0; i < (S.hi ? 28 : 14); i++) { const t = i / (S.hi ? 28 : 14) * TAU; p.push([x + sin(t) * .325, .35 + cos(t) * .325, 0]); } sweep(g, p, ringSec(.02, S.hi ? 7 : 4), { closed: true, side: [0, 0, 1] }); } let st = g.n; pillow(g, .26, .15, .05, { n: 6 }); g.move(st, { rx: PI / 2 }); g.bend(st, (p) => { p[2] *= lerp(1, .35, smooth(-.05, .12, p[0])); }); g.move(st, { x: -.18, y: .845 }); for (const e of [-1, 1]) { tube(g, [[.235, .93, e * .2], [.2, .925, e * .29]], .017, 7); rbox(g, -.03 + e * .11 - .04, .3 - e * .11 - .01, e * .075 - .035, -.03 + e * .11 + .04, .3 - e * .11 + .01, e * .075 + .035, .005, 1); } }),
    steel: S.part('bksteel', (g) => { for (const x of [-.45, .45]) { const p = []; for (let i = 0; i < 24; i++) { const t = i / 24 * TAU; p.push([x + sin(t) * .302, .35 + cos(t) * .302, 0]); } sweep(g, p, barSec(.022, .01, .003), { closed: true, side: [0, 0, 1] }); tube(g, [[x, .35, -.05], [x, .35, .05]], .018, 8); const n = S.hi ? 14 : 6; for (let i = 0; i < n; i++) { const t = i / n * TAU; tube(g, [[x, .35, i % 2 ? .025 : -.025], [x + sin(t) * .3, .35 + cos(t) * .3, 0]], .0022, 3, { caps: 0 }); } } tube(g, [[-.17, .73, 0], [-.185, .83, 0]], .012, 7); tube(g, curve([[.285, .78, 0], [.275, .86, 0], [.27, .9, 0]], 2), .012, 7); tube(g, curve([[.235, .93, -.21], [.27, .935, -.12], [.28, .9, 0], [.27, .935, .12], [.235, .93, .21]], 3), .011, 7); tube(g, [[-.03, .3, -.06], [-.03, .3, .06]], .02, 8); const st = g.n; turn(g, [[.075, -.003], [.09, -.003, 1], [.09, .003, 1], [.075, .003]], 18); g.move(st, { rx: PI / 2, x: -.03, y: .3, z: .045 }); for (const e of [-1, 1]) beam(g, [[-.03, .3, e * .062], [-.03 + e * .11, .3 - e * .11, e * .062]], .014, .02, .004); }),
  });
  S.pram = () => ({
    cloth: S.part('prcloth', (g) => { const st = g.n; rbox(g, -.27, .34, -.2, .27, .6, .27, .06, 3, {}); g.bend(st, (p) => { const k = 1 - .18 * smooth(.6, .34, p[1]); p[0] *= k; p[2] *= k; }); const b = g.n, n = S.hi ? 14 : 7, m = S.hi ? 10 : 5; for (const s of [1, .94]) { const q = g.n; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = (i / n) * PI, a = j / m * 1.75 - .15, r = .285 * s * (1 + .012 * (j % 2 ? -1 : 1)); g.v(cos(t) * .275 * s, .57 + sin(t) * sin(a) * r, -sin(t) * cos(a) * r * .95 + .01, 0, 0, 0); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = q + i * (m + 1) + j; if (s === 1) g.q(c, c + m + 1, c + m + 2, c + 1); else g.q(c, c + 1, c + m + 2, c + m + 1); } } g.soft(b); }),
    black: S.part('prblack', (g) => { for (const x of [-.27, .27]) for (const z of [-.17, .2]) { const p = [], r = .1; for (let i = 0; i < 18; i++) { const t = i / 18 * TAU; p.push([x, .115 + cos(t) * r, z + sin(t) * r]); } sweep(g, p, ringSec(.014, 6), { closed: true, side: [1, 0, 0] }); tube(g, [[x - .01, .115, z], [x + .01, .115, z]], .024, 8); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; tube(g, [[x, .115, z], [x, .115 + cos(t) * r, z + sin(t) * r]], .004, 4, { caps: 0 }); } } }),
    steel: S.part('prsteel', (g) => { for (const x of [-.24, .24]) { tube(g, [[x, .115, -.17], [x * .9, .34, .16]], .01, 6); tube(g, curve([[x, .115, .2], [x * .95, .34, -.1], [x * .95, .62, -.24], [x * .95, .84, -.36]], 3), .01, 6); } tube(g, [[-.228, .84, -.36], [.228, .84, -.36]], .014, 8); for (const z of [-.17, .2]) tube(g, [[-.27, .115, z], [.27, .115, z]], .008, 6); }),
  });
  // a billiard table's leg: heavy and turned, h tall
  S.billiardLeg = (h) => S.part('bleg' + h, (g) => { g.grain = 1; rbox(g, -.1, h - .16, -.1, .1, h, .1, .008, 1); turn(g, [[0, 0], [.055, 0, 1], [.06, .02], [.045, .05], [.05, .09], [.085, h * .45], [.095, h * .58], [.075, h * .67], [.06, h * .7], [.095, h * .73], [.095, h * .75], [.07, h * .77], [0, h * .77]], 18); });
  // a bowl r across at the lip and h deep; a faceted stone; one stem of a flower arrangement (1 tall: it is stretched) and its blossom
  S.bowl = (r, h) => S.part(['bowl', r, h].join(), (g) => turn(g, [[0, 0], [r * .45, 0, 1], [r * .5, h * .08], [r * .85, h * .5], [r, h], [r * .93, h], [r * .78, h * .52], [r * .4, h * .2], [0, h * .16]], 18));
  S.gem = () => S.part('gem', (g) => { const e = new THREE.IcosahedronGeometry(.42, 0), P = e.attributes.position; for (let i = 0; i < P.count; i += 3) { const A = [0, 1, 2].map((k) => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)]), n = norm(cross(sub(A[1], A[0]), sub(A[2], A[0]))), c = [0, 1, 2].map((k) => (A[0][k] + A[1][k] + A[2][k]) / 3), a = A.map((p) => { const q = [0, 1, 2].map((k) => lerp(p[k], c[k], .09)); return g.v(q[0], q[1], q[2], n[0], n[1], n[2]); }), b = A.map((p) => { const l = Math.hypot(p[0], p[1], p[2]), q = [0, 1, 2].map((k) => p[k] * .965), m = norm([n[0] + p[0] / l, n[1] + p[1] / l, n[2] + p[2] / l]); return g.v(q[0], q[1], q[2], m[0], m[1], m[2]); }); g.t(a[0], a[1], a[2]); for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; g.q(b[k], b[j], a[j], a[k]); } } });
  const stemAt = (v, t) => [.05 + t * t * (.3 + v * .06), t * (1.02 - .04 * v), .05 * sin(t * 3 + v)];
  S.stem = (v) => S.part('stem' + v, (g) => { const p = []; for (let i = 0; i <= 6; i++) p.push(stemAt(v, i / 6)); tube(g, p, .009, 5, { size: (t) => [lerp(1.3, .6, t), lerp(1.3, .6, t)] }); for (const t of [.5, .72]) { const a = stemAt(v, t); tube(g, [a, [a[0] + .08, a[1] + .1, a[2] + (t > .6 ? .09 : -.09)]], .005, 4); } });
  S.blossom = (v) => S.part('blossom' + v, (g) => { const rnd = rand(91 + v), at = [stemAt(v, 1), stemAt(v, .86), ...[.5, .72].map((t) => { const a = stemAt(v, t); return [a[0] + .08, a[1] + .1, a[2] + (t > .6 ? .09 : -.09)]; })]; at.forEach((c, i) => { const r = i ? .034 : .05, k = 5; for (let j = 0; j < k; j++) { const t = j / k * TAU + rnd(), st = g.n; pillow(g, r * 1.3, r * 1.5, r * .35, { n: 4 }); g.move(st, { rx: -PI / 2 + .5, y: 0, z: r * .7 }); g.move(st, { ry: t, x: c[0], y: c[1], z: c[2] }); } const st = g.n; pillow(g, r * .7, r * .7, r * .7, { n: 4 }); g.move(st, { x: c[0], y: c[1] + r * .2, z: c[2] }); }); });

  // ---------- the players ----------
  // several shapes in one mesh, each its own colour: list of [fn(g), colour]. turn: the whole thing turned about x
  S.coloured = (list, rx) => {
    const P = [], N = [], C = [], I = [], c = new THREE.Color(); for (const [fn, col] of list) { const g = new Shape(); fn(g); const b = P.length / 3; c.set(col).convertSRGBToLinear(); for (let i = 0; i < g.n; i++) C.push(c.r, c.g, c.b); for (const v of g.P) P.push(v); for (const v of g.N) N.push(v); for (const i of g.I) I.push(b + i); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.setIndex(I); if (rx) o.rotateX(rx); o.computeBoundingSphere(); return o;
  };
  // the seeker's paint blaster: it points along +z, up is +y, and the hand closes round its grip 5 cm under the origin. tank: its paint, which glows
  const INK = '#1f1b33', SUN = '#ffb81f', PINK = '#ff3f82', SNOW = '#f4f1ff', SKY = '#2fc4e8';
  const along = (g, prof, seg, y, z, o) => { const st = g.n; turn(g, prof, seg); g.move(st, Object.assign({ rx: PI / 2, y, z }, o)); };
  S.blaster = () => [
    [(g) => { rbox(g, -.041, .004, -.075, .041, .086, .15, .026, 3, { fine: 1 }); rbox(g, -.03, .07, -.03, .03, .1, .06, .012, 2); }, SUN],
    [(g) => { beam(g, curve([[0, .012, -.012], [0, -.05, -.022], [0, -.105, -.048]], 3), .042, .056, .014, { size: (t) => [1 + .1 * t, 1 + .12 * t * t] }); rbox(g, -.027, -.012, -.05, .027, .012, .125, .01, 2); along(g, [[0, 0], [.027, 0], [.027, .03, 1], [.021, .034], [.021, .11], [.026, .114], [.026, .125, 1], [0, .125]], 16, .044, .145); tube(g, curve([[0, -.008, .02], [0, -.045, .024], [0, -.05, .06], [0, -.012, .085]], 4), .0055, 6); for (const e of [-1, 1]) along(g, [[0, 0], [.024, 0], [.026, .004], [.022, .009], [0, .009]], 16, .046, .02, { rx: 0, rz: -e * PI / 2, x: e * .039 }); }, INK],
    [(g) => { along(g, [[.018, 0], [.034, 0], [.04, .008], [.04, .022], [.034, .032], [.02, .032], [.014, .018]], 18, .044, .262); for (const e of [-1, 1]) along(g, [[0, 0], [.013, 0], [.013, .006], [0, .008]], 12, .046, .02, { rx: 0, rz: -e * PI / 2, x: e * .047 }); beam(g, [[0, -.004, .032], [0, -.032, .04]], .012, .01, .003); rbox(g, -.0425, .02, .095, .0425, .0875, .112, .006, 1); }, PINK],
    [(g) => { turn(g, [[.02, .096], [.034, .1], [.034, .112], [.028, .118]], 16, { z: .012 }); turn(g, [[.026, .196], [.03, .2], [.028, .212], [.01, .218], [0, .218]], 16, { z: .012 }); rbox(g, -.0425, .02, .118, .0425, .0875, .125, .004, 1); }, SNOW],
  ];
  S.blasterTank = () => [[(g) => turn(g, [[.026, .112], [.04, .118], [.05, .135], [.05, .175], [.042, .194], [.026, .2]], 20, { z: .012 }), PINK]];
  // the seeker's goggles on a round head of radius .2 (its middle at y): the lens, then the frame, strap and the belt round the waist
  const lensAt = (t, v) => { const k = Math.pow(max(0, 1 - Math.pow(abs(t) / 1.08, 5)), .5), h = .052 * k * (1 - .28 * Math.exp(-t * t / .02) * (v < 0 ? 1 : 0)), r = .209 + .016 * (1 - v * v) * k; return [sin(t) * r, 1.0 + v * h, cos(t) * r]; };
  S.lens = () => [[(g) => { const n = 26, m = 6, st = g.n; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = lensAt((i / n * 2 - 1) * 1.075, j / m * 2 - 1); g.v(p[0], p[1], p[2], 0, 0, 0); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = st + i * (m + 1) + j; g.q(a, a + m + 1, a + m + 2, a + 1); } g.soft(st); }, '#14121f']];
  S.goggles = () => {
    const rim = []; for (let i = 0; i < 22; i++) rim.push(lensAt((i / 22 * 2 - 1) * 1.08, 1)); for (let i = 0; i < 22; i++) rim.push(lensAt((1 - i / 22 * 2) * 1.08, -1));
    return [
      [(g) => sweep(g, rim, ringSec(.0095, 7), { closed: true, side: [0, 1, 0] }), SUN],
      [(g) => { const p = []; for (let i = 0; i <= 26; i++) { const t = 1.02 + i / 26 * (TAU - 2.04); p.push([sin(t) * .2045, 1.0 - .012 * (1 - cos(t)), cos(t) * .2045]); } sweep(g, p, barSec(.036, .008, .003), { side: [0, 1, 0] }); }, INK],
      [(g) => { for (const e of [-1, 1]) { const st = g.n; turn(g, [[0, 0], [.028, 0], [.03, .006], [.024, .018], [0, .02]], 14); g.move(st, { rz: PI / 2 * -e }); g.move(st, { x: e * .2, y: 1.0, z: .07 }); } }, PINK],
    ];
  };
  // a belt with a buckle in front and three little tins of paint behind. at(t): where the waist is, going round; y how high
  const belt = (at, y, out) => {
    const p = []; for (let i = 0; i < 40; i++) { const q = at(i / 40 * TAU); p.push([q[0], y, q[1]]); } const f = at(0);
    return [[(g) => sweep(g, p, barSec(.046, .014, .004), { closed: true, side: [0, 1, 0] }), INK], [(g) => { rbox(g, -.036, y - .03, f[1] - .002, .036, y + .03, f[1] + .016, .007, 2); for (const t of out) { const q = at(t), k = 1.15; turn(g, [[.0, y + .042], [.033, y + .042], [.034, y + .046], [.034, y + .056], [.03, y + .06], [0, y + .06]], 14, { x: q[0] * k, z: q[1] * k }); } }, SNOW],
      ...out.map((t, i) => [(g) => { const q = at(t), k = 1.15; turn(g, [[0, y - .036], [.028, y - .036], [.031, y - .032], [.031, y + .042]], 14, { x: q[0] * k, z: q[1] * k }); }, [SKY, SUN, PINK][i % 3]]), [(g) => rbox(g, -.02, y - .015, f[1] + .008, .02, y + .015, f[1] + .02, .004, 1), PINK]];
  };
  S.dollBelt = () => belt((t) => [sin(t) * .194, cos(t) * .172], .1, [PI - .62, PI, PI + .62]);
  // the same for the block (44 x 100 x 30 cm): its goggles go on the flat front, its belt runs square
  S.blockBelt = () => belt((t) => { const s = sin(t), c = cos(t), k = 1 / Math.pow(Math.pow(abs(s), 14) + Math.pow(abs(c), 14), 1 / 14); return [s * k * .226, c * k * .156]; }, .3, [PI - .5, PI, PI + .5]);
  const blockRim = (w, h, r) => roundRect(-w / 2, .8 - h / 2, w / 2, .8 + h / 2, r, 5);
  S.blockLens = () => [[(g) => slab(g, blockRim(.35, .1, .045), front(.15), .022, .01), '#14121f']];
  S.blockGoggles = () => [[(g) => sweep(g, blockRim(.36, .11, .05).map((q) => [q[0], q[1], .16]), ringSec(.011, 7), { closed: true, side: [0, 0, 1] }), SUN],
    [(g) => { const at = (t) => { const s = sin(t), c = cos(t), k = 1 / Math.pow(Math.pow(abs(s), 14) + Math.pow(abs(c), 14), 1 / 14); return [s * k * .225, .8, c * k * .155]; }, p = []; for (let i = 0; i <= 36; i++) p.push(at(.95 + i / 36 * (TAU - 1.9))); sweep(g, p, barSec(.034, .01, .003), { side: [0, 1, 0] }); }, INK]];
  // smooth shading for a three.js shape that has been bent: points in the same place are shaded as one
  S.resoft = (geo) => { const g = new Shape(), P = geo.attributes.position, N = geo.attributes.normal; for (let i = 0; i < P.count; i++) g.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); g.I = [...geo.index.array]; g.soft(0); for (let i = 0; i < N.count; i++) N.setXYZ(i, g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]); return geo; };
  return S;
};
