/* Longspur: the tack on a saddled horse, made here in code and fitted to the sculpted horse (js/horse.js) from the
 * horse's own measurements: the rings round its barrel, its top line, the joints of its head.
 *
 * A stock saddle of the 1880s: a folded striped blanket, square skirts, a dished seat between a slick fork with its
 * horn and a high cantle, fenders and bentwood stirrups (the stirrup leather turned a quarter so the stirrup faces
 * the boot), a mohair cinch on its rings and latigos, a blanket roll and saddle pockets behind. A bridle with a
 * browband and throatlatch, bit rings, and split reins laid back to the horn.
 *
 * One skinned mesh, bound to the horse's own skeleton plus four joints of its own (stirL, stirR, irnL, irnR): what lies on the back
 * bends with the back, the bridle rides the head, the reins stretch between the two, and the stirrups follow the
 * rider's boots or swing empty. Everything is lit by the people's gear material (people.gear: vertex colours and a
 * surf attribute [roughness, metal, weave]).
 *
 *   horse.tack.bones(tpl)        the extra joints a saddled horse needs: [{ name, parent, pos }]
 *   horse.tack.make(coat, rig)   { geo, far, mat, step(rig, dt), hold }: far is the little that shows from a long way
 *                                off; hold is where a rider's rein hand goes, on the horse at rest
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, { clamp, lerp, smooth } = LS, PI = Math.PI, TAU = PI * 2, horse = LS.horse;
if (!horse) return;
const rgb = (c, k) => { const a = MK.rgb(c); k = k == null ? 1 : k; return [a[0] * k, a[1] * k, a[2] * k]; };
const LEATHER = rgb('#5e3722'), SEAT = rgb('#6b3f25'), DARK = rgb('#2e1b11'), STEEL = rgb('#8f8c86'), WOOD = rgb('#6f4a2a'), CANVAS = rgb('#5f594c'), MOHAIR = rgb('#6c6352'), STRAP = rgb('#3a2417');
// surf: how rough, how much metal, how much weave shows
const S_LEA = [0.56, 0, 0.3], S_SEAT = [0.44, 0, 0.2], S_CLOTH = [0.96, 0, 1], S_METAL = [0.36, 1, 0], S_WOOD = [0.62, 0, 0.5];
const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mix3 = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// evenly spaced values from a to b, with a pair either side of each edge so a stripe's edge stays sharp
const steps = (a, b, n, edges) => { const o = []; for (let i = 0; i <= n; i++) o.push(lerp(a, b, i / n)); for (const e of edges || []) if (e > a && e < b) o.push(e - 0.0006, e + 0.0006); return o.sort((p, q) => p - q); };
// a smooth line through points (Catmull-Rom), n pieces
function curve(P, n) {
  const o = [], m = P.length - 1;
  for (let i = 0; i <= n; i++) { const f = i / n * m, k = Math.min(m - 1, Math.floor(f)), t = f - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(m, k + 2)], q = [];
    for (let j = 0; j < 3; j++) q.push(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)); o.push(q); }
  return o;
}

// ---------- a mesh being put together ----------
class Acc {
  constructor() { this.p = []; this.c = []; this.s = []; this.bi = []; this.bw = []; this.ix = []; }
  // sk: [joint, weight, joint, weight, ...] up to three
  v(q, col, surf, sk) { const n = this.p.length / 3; this.p.push(q[0], q[1], q[2]); this.c.push(col[0], col[1], col[2]); this.s.push(surf[0], surf[1], surf[2]); const w0 = sk[1], w1 = sk[3] || 0, w2 = sk[5] || 0, sum = (w0 + w1 + w2) || 1; this.bi.push(sk[0], sk[2] || 0, sk[4] || 0, 0); this.bw.push(w0 / sum, w1 / sum, w2 / sum, 0); return n; }
  // a net of nu x nv squares; f(i, j) gives each corner. wrap: the last column is the first again
  grid(nu, nv, f, wrap) {
    const w = wrap ? nu : nu + 1, id = []; for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++) id.push(f(i, j));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const i2 = wrap ? (i + 1) % nu : i + 1, a = id[j * w + i], b = id[j * w + i2], c = id[(j + 1) * w + i2], d = id[(j + 1) * w + i]; this.ix.push(a, b, c, a, c, d); }
  }
  // a sheet with some thickness: fn(u, v) -> { p, n } is its under side and which way is out; o: th (a number or th(u, v)), col, surf, skin, under
  sheet(us, vs, fn, o) {
    const nu = us.length - 1, nv = vs.length - 1, th = o.th || 0, thk = typeof th === 'function' ? th : () => th, Q = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) Q.push(fn(us[i], vs[j]));
    const put = (i, j, k) => { const q = Q[j * (nu + 1) + i], p = add(q.p, q.n, k); return this.v(p, typeof o.col === 'function' ? o.col(us[i], vs[j], p) : o.col, o.surf, o.skin(p)); };
    this.grid(nu, nv, (i, j) => put(i, j, thk(us[i], vs[j])));
    if (th) { const edge = (n, g) => this.grid(n, 1, (i, j) => { const e = g(i); return put(e[0], e[1], j ? 0 : thk(us[e[0]], vs[e[1]])); }); edge(nu, (i) => [i, 0]); edge(nu, (i) => [i, nv]); edge(nv, (i) => [0, i]); edge(nv, (i) => [nu, i]); if (o.under) this.grid(nu, nv, (i, j) => put(i, j, 0)); }
  }
  // a strap along a line: P its points, N which way is out at each, w how wide (a number or w(s)), t how thick.
  // o.wd(s): which way its width runs, when that is not simply across the line; o.thin: its face only
  band(P, N, w, t, o) {
    const n = P.length, R = [];
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], s = i / (n - 1), tan = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], wd = unit(o.wd ? o.wd(s, tan) : cross(tan, N[i])), hw = (typeof w === 'function' ? w(s) : w) / 2, lf = o.lift || 0;
      const mk = (side, k) => { const p = [P[i][0] + wd[0] * hw * side + N[i][0] * (lf + k), P[i][1] + wd[1] * hw * side + N[i][1] * (lf + k), P[i][2] + wd[2] * hw * side + N[i][2] * (lf + k)]; return this.v(p, typeof o.col === 'function' ? o.col(s) : o.col, o.surf, o.skin(p, s)); };
      R.push(o.thin ? [mk(-1, t), mk(1, t)] : [mk(-1, t), mk(1, t), mk(1, t), mk(1, 0), mk(1, 0), mk(-1, 0), mk(-1, 0), mk(-1, t)]); }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < R[i].length; k += 2) { const a = R[i][k], b = R[i][k + 1], c = R[i + 1][k + 1], d = R[i + 1][k]; this.ix.push(a, b, c, a, c, d); }
  }
  // a round rod along a line. r: a number or r(s); o.loop: it closes; o.up: a direction to keep its seam from twisting; o.flat: squash
  tube(P, r, seg, o) {
    const n = P.length, ring = []; let u = o.up ? o.up.slice() : [0, 1, 0];
    for (let i = 0; i < n; i++) { const a = P[o.loop ? (i - 1 + n) % n : Math.max(0, i - 1)], b = P[o.loop ? (i + 1) % n : Math.min(n - 1, i + 1)], tn = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), d = u[0] * tn[0] + u[1] * tn[1] + u[2] * tn[2];
      u = [u[0] - d * tn[0], u[1] - d * tn[1], u[2] - d * tn[2]]; if (Math.hypot(u[0], u[1], u[2]) < 1e-4) u = [tn[2], 0, -tn[0]]; u = unit(u); const w = cross(tn, u), s = i / (n - 1), rr = typeof r === 'function' ? r(s) : r, row = [];
      for (let k = 0; k < seg; k++) { const an = k / seg * TAU, c = Math.cos(an) * rr, sn = Math.sin(an) * rr * (o.flat || 1), p = [P[i][0] + u[0] * c + w[0] * sn, P[i][1] + u[1] * c + w[1] * sn, P[i][2] + u[2] * c + w[2] * sn]; row.push(this.v(p, typeof o.col === 'function' ? o.col(s, an) : o.col, o.surf, o.skin(p, s))); }
      ring.push(row); }
    for (let i = 0; i < (o.loop ? n : n - 1); i++) { const A = ring[i], B = ring[(i + 1) % n]; for (let k = 0; k < seg; k++) { const k2 = (k + 1) % seg; this.ix.push(A[k], A[k2], B[k2], A[k], B[k2], B[k]); } }
  }
  // a rounded lump: an egg of radii r about c, pushed about by o.warp(p, across 0..TAU, down 0..PI)
  blob(c, r, nu, nv, o) { this.grid(nu, nv, (i, j) => { const a = i / nu * TAU, b = j / nv * PI, sb = Math.sin(b); let p = [c[0] + Math.cos(a) * sb * r[0], c[1] + Math.cos(b) * r[1], c[2] + Math.sin(a) * sb * r[2]]; if (o.warp) p = o.warp(p, a, b); return this.v(p, typeof o.col === 'function' ? o.col(p) : o.col, o.surf, o.skin(p)); }, true); }
  build() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('surf', new T.Float32BufferAttribute(this.s, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.bi, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.bw, 4)); g.setIndex(this.ix); g.computeVertexNormals(); return g;
  }
}

// ---------- the horse as something to fit to ----------
// The barrel: at(z, d, lift) is the point d metres down the side from the spine (d < 0: the off side) at z along the
// back, lifted off the hide, with the way out from it; len(z) is how far round it is from spine to belly line.
function barrel(I) {
  const R = I.rings.map((r) => { const L = [0]; for (let i = 1; i < r.pts.length; i++) L.push(L[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1])); return { z: r.z, p: r.pts, L }; });
  const z0 = R[0].z, z1 = R[R.length - 1].z, dz = (z1 - z0) / (R.length - 1);
  const on = (r, a) => { a = clamp(a, 0, r.L[r.L.length - 1]); let i = 1; while (i < r.L.length - 1 && r.L[i] < a) i++; const f = (a - r.L[i - 1]) / ((r.L[i] - r.L[i - 1]) || 1); return [lerp(r.p[i - 1][0], r.p[i][0], f), lerp(r.p[i - 1][1], r.p[i][1], f)]; };
  const raw = (z, a) => { const f = clamp((z - z0) / dz, 0, R.length - 1.001), i = Math.floor(f), t = f - i, p = on(R[i], a), q = on(R[i + 1], a); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), z]; };
  const len = (z) => { const f = clamp((z - z0) / dz, 0, R.length - 1.001), i = Math.floor(f), t = f - i; return lerp(R[i].L[R[i].L.length - 1], R[i + 1].L[R[i + 1].L.length - 1], t); };
  const at = (z, d, lift) => { const a = Math.abs(d), sd = d < 0 ? -1 : 1, p = raw(z, a), e = 0.012, dn = raw(z, a + e), up = raw(z, Math.max(0, a - e)), fw = raw(z + e, a), bk = raw(z - e, a);
    let n = cross([fw[0] - bk[0], fw[1] - bk[1], fw[2] - bk[2]], [dn[0] - up[0], dn[1] - up[1], 0]); if (a < 0.002) n = [0, 1, n[2] * 0.5]; n = unit(n); n[0] *= sd; p[0] *= sd; lift = lift || 0; return { p: [p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift], n }; };
  return { at, len };
}
// The head: snap(p, lift) moves a point onto the hide nearest it
function headOf(t) {
  const P = t.geo.Body.attributes.position, N = t.geo.Body.attributes.normal, pick = []; for (let i = 0; i < P.count; i++) if (P.getZ(i) > 0.5 && P.getY(i) > 1.3) pick.push(i);
  return (p, lift) => { let best = pick[0], bd = 1e9; for (const i of pick) { const dx = P.getX(i) - p[0], dy = P.getY(i) - p[1], dz = P.getZ(i) - p[2], d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = i; } }
    const n = unit([N.getX(best), N.getY(best), N.getZ(best)]), k = (P.getX(best) - p[0]) * n[0] + (P.getY(best) - p[1]) * n[1] + (P.getZ(best) - p[2]) * n[2] + lift; return { p: [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k], n }; };
}

// ---------- where things go ----------
function plan(t) {
  if (t.tackPlan) return t.tackPlan;
  const I = t.info, J = t.at, sz = J.back.z + 0.04, top = horse.topAt(I, sz), seatY = top + 0.105, lo = horse.girthHalf(I, sz + 0.2) + 0.085, bar = barrel(I);
  // the rider's ankle (folk.js puts it there), the stirrup's tread under the ball of the foot and its bolt above the instep
  const ankle = [lo, seatY + 0.045 - 0.6, sz + 0.2], tread = [lo, ankle[1] - 0.1, ankle[2] + 0.09], bolt = [lo, tread[1] + 0.17, tread[2]], zp = sz + 0.12, piv = bar.at(zp, 0.2, 0.03).p;
  // the fork sits over the withers; the horn's cap is where the reins end and where a rider's rein hand rests
  const zf = sz + 0.235, forkY = horse.topAt(I, zf) + 0.018, horn = [0, forkY + 0.135, zf + 0.03];
  return (t.tackPlan = { I, J, sz, top, seatY, lo, bar, ankle, tread, bolt, zp, piv, zf, forkY, horn, zc: 0.055, hang: Math.atan2(bolt[2] - piv[2], piv[1] - bolt[1]) });
}
function bones(t) { const q = plan(t), mx = (p) => [-p[0], p[1], p[2]], b = [q.lo, q.bolt[1], q.bolt[2]]; return [{ name: 'stirL', parent: 'back', pos: q.piv }, { name: 'stirR', parent: 'back', pos: mx(q.piv) }, { name: 'irnL', parent: 'stirL', pos: b }, { name: 'irnR', parent: 'stirR', pos: mx(b) }]; }

// ---------- building it ----------
function build(t, c, far) {
  const q = plan(t), { J, sz, bar, lo, tread, bolt, zp, zc } = q, bi = t.bi, A = new Acc(), nB = t.names.length, b1 = rgb(c.blanket || '#8f2f25'), b2 = rgb(c.blanket2 || '#2b2f3a'), D = far ? 0.45 : 1, N = (n) => Math.max(2, Math.round(n * D));
  // which of the back's joints carry a point: the loins behind the seat, the chest ahead of the fork
  const spine = (p) => { const l = smooth(J.back.z + 0.1, J.back.z - 0.18, p[2]), ch = smooth(J.chest.z - 0.1, J.chest.z + 0.12, p[2]) * (1 - l); return [bi.back, 1 - l - ch, bi.loin, l, bi.chest, ch]; };
  const squ = (u, v) => { const m = Math.max(Math.abs(u), Math.abs(v)); return m < 1e-5 ? 1 : m / Math.pow(Math.pow(Math.abs(u), 5) + Math.pow(Math.abs(v), 5), 0.2); };      // rounds a square's corners

  // the blanket: folded wool, banded near its ends and along its edges
  { const z0 = sz - 0.36, z1 = sz + 0.3, d1 = 0.52, e = [z0 + 0.03, z0 + 0.075, z0 + 0.095, z0 + 0.112, z1 - 0.112, z1 - 0.095, z1 - 0.075, z1 - 0.03], f = [-d1 + 0.025, -d1 + 0.07, d1 - 0.07, d1 - 0.025];
    const band = (z, d) => { const a = Math.min(z - z0, z1 - z), g = d1 - Math.abs(d); return (a > 0.03 && a < 0.075) || (a > 0.095 && a < 0.112) || (g > 0.025 && g < 0.07); };
    A.sheet(steps(z0, z1, N(22), far ? [] : e), steps(-d1, d1, N(28), far ? [] : f), (z, d) => bar.at(z, d, 0.003), { th: 0.012, col: (z, d) => (band(z, d) ? b2 : b1), surf: S_CLOTH, skin: spine }); }
  // the skirts: two big squares of leather under everything
  { const zm = sz - 0.02, hz = 0.285, hd = 0.385; A.sheet(steps(-1, 1, N(18)), steps(-1, 1, N(22)), (u, v) => { const k = squ(u, v); return bar.at(zm + hz * u * k, hd * v * k, 0.016); }, { th: 0.011, col: LEATHER, surf: S_LEA, skin: spine }); }
  // the seat: dished, narrowing to the fork, its sides rolling down onto the skirts
  const seatLift = (w, d) => { const half = lerp(0.25, 0.15, smooth(0, 0.24, w)), h = 0.03 - 0.012 * smooth(0.05, 0.24, w) + 0.03 * smooth(-0.04, -0.16, w); return 0.026 + h * (1 - smooth(half * 0.35, half, Math.abs(d))); };
  A.sheet(steps(sz - 0.17, sz + 0.25, N(18)), steps(-0.26, 0.26, N(16)), (z, d) => bar.at(z, d, seatLift(z - sz, d)), { col: (z, d) => mix3(SEAT, LEATHER, smooth(0.1, 0.22, Math.abs(d))), surf: S_SEAT, skin: spine });
  // the cantle: a dished wall behind the rider, leaning back, bound along its top
  { const z0 = sz - 0.15, R = 0.176, th = 1.16, ang = steps(-th, th, N(14)), ups = steps(0, 1, N(4)), rim = [];
    const pt = (a, v) => { const x = R * Math.sin(a), z = z0 + R * (1 - Math.cos(a)) * 0.85, base = bar.at(z, x, seatLift(z - sz, x) - 0.004), H = 0.105 * Math.pow(Math.cos(a * 1.05), 0.75); return { p: [x, base.p[1] + H * v, z - 0.045 * v * Math.cos(a)], n: unit([Math.sin(a), 0.32, -Math.cos(a)]) }; };
    A.sheet(ang, ups, pt, { th: 0.02, under: true, col: LEATHER, surf: S_LEA, skin: spine });
    for (const a of ang) { const e = pt(a, 1); rim.push(add(e.p, e.n, 0.01)); } A.tube(rim, 0.0125, far ? 4 : 6, { col: DARK, surf: S_LEA, skin: spine, up: [0, 1, 0] }); }
  // the fork over the withers, and the horn
  { const zf = q.zf, cy = q.forkY, c0 = [0, cy, zf];
    A.blob(c0, [0.108, 0.088, 0.046], N(14), N(8), { col: LEATHER, surf: S_LEA, skin: spine, warp: (p) => { const dn = Math.max(0, (cy - p[1]) / 0.088); return [p[0] * (1 + 0.55 * dn * dn), Math.max(p[1], cy - 0.07), p[2] + (p[1] - cy) * 0.22 + 0.01 * dn]; } });
    if (!far) { const hb = [0, cy + 0.08, zf + 0.018]; A.tube([hb, add(hb, [0, 0.03, 0.008], 1), add(hb, [0, 0.055, 0.018], 1)], (s) => 0.019 - 0.004 * Math.sin(s * PI), 8, { col: LEATHER, surf: S_LEA, skin: spine, up: [1, 0, 0] });
      A.blob(add(hb, [0, 0.062, 0.02], 1), [0.036, 0.012, 0.036], 10, 5, { col: DARK, surf: S_SEAT, skin: spine, warp: (p) => [p[0], p[1] - (p[2] - hb[2] - 0.02) * 0.3, p[2]] }); }
  }
  // the blanket roll behind the cantle, in its two straps, and the saddle pockets under it
  { const zb = sz - 0.285, yb = bar.at(zb, 0, 0.03).p[1] + 0.052, nr = N(16), xs = [], rad = []; for (let i = 0; i <= nr; i++) { const x = 0.29 * Math.sin((i / nr * 2 - 1) * PI / 2); xs.push(x); rad.push(0.054 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / 0.29, 14)), 0.5)); }
    const line = xs.map((x) => [x, yb - 0.28 * x * x, zb]);
    A.tube(line, (s) => rad[Math.round(s * nr)], far ? 6 : 10, { col: (s, an) => mix3(CANVAS, b2, Math.abs(xs[Math.round(s * nr)]) > 0.2 && Math.abs(xs[Math.round(s * nr)]) < 0.235 ? 0.7 : 0), surf: S_CLOTH, skin: spine, up: [0, 1, 0] });
    if (!far) for (const x of [-0.13, 0.13]) { const loop = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; loop.push([x, yb - 0.28 * x * x + Math.cos(a) * 0.057, zb + Math.sin(a) * 0.057]); } A.tube(loop, 0.0055, 5, { loop: true, col: STRAP, surf: S_LEA, skin: spine, up: [1, 0, 0] }); }
    for (const sd of [1, -1]) { const zm = zb - 0.03, dm = 0.375, bag = (u, v, lf) => { const k = squ(u, v); return bar.at(zm + 0.105 * u * k, sd * (dm + 0.125 * v * k), lf); };
      A.sheet(steps(-1, 1, N(8)), steps(-1, 1, N(8)), (u, v) => bag(u, v, 0.028), { th: (u, v) => 0.022 + 0.05 * Math.pow((1 - u * u * u * u) * (1 - v * v * v * v), 0.6), col: LEATHER, surf: S_LEA, skin: spine });
      if (!far) { A.sheet(steps(-1, 1, 8), steps(-1, 0.25, 6), (u, v) => bag(u * 1.03, v, 0.03 + 0.022 + 0.05 * Math.pow((1 - Math.min(1, u * u * u * u)) * (1 - v * v * v * v), 0.6)), { th: 0.007, col: DARK, surf: S_LEA, skin: spine });
        const st = []; const sn = []; for (let i = 0; i <= 5; i++) { const v = -0.9 + 1.5 * i / 5, e = bag(0, v, 0.062 + 0.05 * Math.pow(1 - v * v * v * v, 0.6) - (i < 4 ? 0 : 0.007)); st.push(e.p); sn.push(e.n); } A.band(st, sn, 0.022, 0.004, { col: STRAP, surf: S_LEA, skin: spine, thin: true }); } }
    if (!far) A.sheet(steps(zb - 0.11, zb + 0.05, 4), steps(-0.26, 0.26, 10), (z, d) => bar.at(z, d, 0.028), { th: 0.006, col: LEATHER, surf: S_LEA, skin: spine }); }
  if (far) return A.build();

  // the cinch under the chest, its rings, and the latigos down to them from the saddle's rigging
  { const zr = sz + 0.2, dr = 0.385, dq = 0.7;
        // (the cinch is nine cords side by side, drawn together toward each ring, with a woven bar where it crosses the belly line)
    { const wide = (f) => lerp(1, 0.5, smooth(0.55, 1, Math.abs(f))), hw = 0.05, vs = steps(-1, 1, 18), fs = steps(-1, 1, 22, [-0.5, -0.44, -0.03, 0.03, 0.44, 0.5]);
      A.sheet(fs, vs, (f, v) => { const z = zc + v * hw * wide(f), fl = bar.len(z), d = (fl - (fl - dq - 0.03) * Math.abs(f)) * (f < 0 ? -1 : 1), e = bar.at(z, Math.abs(f) < 1e-4 ? fl : d, 0.004); if (Math.abs(f) < 1e-4) e.p[0] = 0; return e; },
        { th: (f, v) => 0.0085 - 0.0035 * (Math.round((v + 1) * 9) % 2), col: (f, v) => { const af = Math.abs(f), bar2 = af < 0.03 || (af > 0.44 && af < 0.5); return mix3(MOHAIR, DARK, bar2 ? 0.5 : Math.round((v + 1) * 9) % 2 ? 0.42 : 0); }, surf: S_CLOTH, skin: spine }); }
    for (const sd of [1, -1]) { const lat = [], ln = []; for (let i = 0; i <= 7; i++) { const s = i / 7, e = bar.at(lerp(zr, zc, s), sd * lerp(dr + 0.02, dq - 0.02, s), 0.008); lat.push(e.p); ln.push(e.n); } A.band(lat, ln, 0.04, 0.005, { col: STRAP, surf: S_LEA, skin: spine });
      for (const [z, d, R] of [[zr, dr, 0.027], [zc, dq, 0.031]]) { const e = bar.at(z, sd * d, 0.011), t1 = unit(cross(e.n, [0, 0, 1])), t2 = cross(e.n, t1), ring = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ring.push([e.p[0] + (t1[0] * Math.cos(a) + t2[0] * Math.sin(a)) * R, e.p[1] + (t1[1] * Math.cos(a) + t2[1] * Math.sin(a)) * R, e.p[2] + (t1[2] * Math.cos(a) + t2[2] * Math.sin(a)) * R]); } A.tube(ring, 0.0048, 5, { loop: true, col: STEEL, surf: S_METAL, skin: spine, up: e.n }); } } }

  // the fenders and stirrups: the fender lies on the horse under the rider's leg, the leather below it turns a quarter
  // so the stirrup faces the boot. From a little way down they belong to the stirrup's own joint, and the stirrup itself
  // to a joint at its bolt, which keeps it hanging plumb however the leather swings
  for (const sd of [1, -1]) { const st = nB + (sd > 0 ? 0 : 1), ir = st + 2, sx = (p) => [p[0] * sd, p[1], p[2]], e0 = bar.at(zp, 0.16, 0.03), e1 = bar.at(zp + 0.012, 0.27, 0.031), e2 = bar.at(zp + 0.03, 0.385, 0.031);
    const low = bar.at(zp + 0.06, 0.5, 0.03), path = curve([e0.p, e1.p, e2.p, [Math.max(low.p[0], lo - 0.075), low.p[1], zp + 0.075], [lo - 0.05, bolt[1] + 0.085, bolt[2] - 0.035], [lo - 0.012, bolt[1] + 0.03, bolt[2] - 0.006], [lo, bolt[1] + 0.002, bolt[2]]], 16);
    const P = path.map(sx), Nn = path.map((p, i) => { const s = i / 16, o = s < 0.4 ? bar.at(lerp(zp, zp + 0.03, s / 0.4), lerp(0.16, 0.385, s / 0.4)).n : [1, 0.12, 0]; const n = mix3(o, [0.25, 0.1, -1], smooth(0.74, 0.97, s)); return unit([n[0] * sd, n[1], n[2]]); });
    const skin = (p, s) => { const k = smooth(0.1, 0.42, s), w = spine(p); return [st, k, w[0], w[1] * (1 - k), w[2], w[3] * (1 - k)]; };
    A.band(P, Nn, (s) => lerp(lerp(0.075, 0.2, smooth(0.02, 0.3, s)), 0.07, smooth(0.5, 0.82, s)), 0.007, { col: (s) => mix3(LEATHER, STRAP, smooth(0.7, 0.85, s)), surf: S_LEA, skin });
    // the stirrup: a bentwood bow on a bolt, wide at the tread
    const own = () => [ir, 1], cxy = [lo, tread[1] + 0.085], bow = curve([[lo - 0.036, bolt[1]], [lo - 0.058, tread[1] + 0.085], [lo - 0.066, tread[1] + 0.03], [lo - 0.052, tread[1] + 0.004], [lo - 0.02, tread[1]], [lo + 0.02, tread[1]], [lo + 0.052, tread[1] + 0.004], [lo + 0.066, tread[1] + 0.03], [lo + 0.058, tread[1] + 0.085], [lo + 0.036, bolt[1]]].map((p) => [p[0], p[1], tread[2]]), 26);
    A.band(bow.map(sx), bow.map((p) => { const n = unit([p[0] - cxy[0], (p[1] - cxy[1]) * 0.8, 0]); return [n[0] * sd, n[1], 0]; }), (s) => lerp(0.034, 0.058, Math.pow(Math.sin(s * PI), 0.7)), 0.0095, { col: WOOD, surf: S_WOOD, skin: own, wd: () => [0, 0, 1], lift: -0.0095 });
    A.tube([[lo - 0.043, bolt[1], bolt[2]], [lo + 0.043, bolt[1], bolt[2]]].map(sx), 0.0068, 6, { col: STEEL, surf: S_METAL, skin: own, up: [0, 1, 0] }); }

  // the bridle: crown behind the ears, browband, cheeks down to the bit rings, a throatlatch; then the reins
  { const snap = headOf(t), hd = () => [bi.head, 1], M = q.I.mouth, E = J.earL, jn = [0.074, E.y - 0.082, E.z - 0.028];
    const strap = (pts, n, w, lift) => { const P = [], Nn = []; for (const p of curve(pts, n)) { const e = snap(p, lift == null ? 0.004 : lift); P.push(e.p); Nn.push(e.n); } A.band(P, Nn, w || 0.017, 0.004, { col: STRAP, surf: S_LEA, skin: hd }); return P; };
    const mir = (pts) => pts.concat(pts.slice(0, -1).reverse().map((p) => [-p[0], p[1], p[2]]));
    for (const sd of [1, -1]) strap([[M[0] + 0.012, M[1] + 0.03, M[2] - 0.004], lerp3(M, jn, 0.35), lerp3(M, jn, 0.7), jn].map((p) => [p[0] * sd, p[1], p[2]]), 12);
    strap(mir([jn, [0.05, E.y + 0.02, E.z - 0.07], [0, E.y + 0.04, E.z - 0.085]]), 14);
    strap(mir([jn, [0.062, E.y - 0.02, E.z + 0.05], [0.03, E.y, E.z + 0.068], [0, E.y, E.z + 0.072]]), 14, 0.02);
    strap(mir([jn, [0.092, jn[1] - 0.11, jn[2] - 0.06], [0.07, jn[1] - 0.23, jn[2] - 0.085], [0, jn[1] - 0.275, jn[2] - 0.08]]), 16, 0.013);
    for (const sd of [1, -1]) { const cr = snap([M[0] * sd + 0.004 * sd, M[1] - 0.004, M[2] - 0.002], 0.008), ring = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ring.push([cr.p[0], cr.p[1] + Math.cos(a) * 0.029, cr.p[2] + Math.sin(a) * 0.029]); }
      A.tube(ring, 0.0045, 5, { loop: true, col: STEEL, surf: S_METAL, skin: hd, up: [1, 0, 0] });
      // a rein: off the ring, down in a slack curve along the neck and up over the withers to the horn; it stretches between head and back
      const a = [cr.p[0] + 0.004 * sd, cr.p[1] - 0.03, cr.p[2] - 0.004], h = q.horn, b = [0.035 * sd, h[1] - 0.03, h[2] - 0.035], line = curve([a, [0.13 * sd, a[1] - 0.06, lerp(a[2], b[2], 0.3)], [0.165 * sd, lerp(a[1], b[1], 0.45) - 0.07, lerp(a[2], b[2], 0.62)], [0.1 * sd, b[1] - 0.02, b[2] + 0.12], b], 22);
      A.tube(line, 0.0042, 5, { col: STRAP, surf: S_LEA, up: [0, 1, 0], skin: (p, s) => { const k = 1 - smooth(0.02, 0.92, s), w = spine(p); return [bi.head, k, w[0], w[1] * (1 - k), w[4], w[5] * (1 - k)]; } }); } }
  return A.build();
}
function lerp3(a, b, f) { return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }

// ---------- on a horse ----------
const made = {};
function make(coat, rig) {
  const t = horse.tpl, c = horse.COATS[coat], q = plan(t), m = made[coat] || (made[coat] = { geo: build(t, c, false), far: build(t, c, true) });
  const st = { k: 0, a: [0, 0], v: [0, 0] }, B = rig.B, rest = [B.stirL.position.clone(), B.stirR.position.clone()];
  // the stirrups: under a rider they follow the boots (which draw back and up at a gallop); empty, they hang straight
  // down and swing with the horse's stride
  const step = (r, dt) => { const v = r.c.v || 0, gal = smooth(7, 12, v), ridden = r.rider ? 1 : 0; st.k += (ridden - st.k) * (1 - Math.exp(-dt * 6)); const free = 1 - st.k, move = smooth(0.05, 0.7, v), run = smooth(5.5, 11, v);
    for (let i = 0; i < 2; i++) { const b = i ? B.stirR : B.stirL, sw = Math.sin(TAU * r.phase * (run > 0.5 ? 1 : 2) + i * PI) * move * (0.1 + 0.16 * run);
      b.position.set(rest[i].x, rest[i].y + 0.05 * gal * st.k, rest[i].z - 0.07 * gal * st.k); b.rotation.set((q.hang + sw) * free, 0, (i ? 1 : -1) * 0.05 * run * free * Math.abs(sw) * 4); (i ? B.irnR : B.irnL).rotation.set(-b.rotation.x * 0.9, 0, -b.rotation.z); } };
  return { geo: m.geo, far: m.far, mat: LS.people.gear(), step, hold: [0.03, q.horn[1] + 0.03, q.horn[2] - 0.085] };
}
horse.tack = { bones, make };
})();
