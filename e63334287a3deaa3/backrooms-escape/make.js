/* Backrooms Escape: the slow makings. The pictures of the rooms (wallpaper, carpet, ceiling, noise) and the skins of the entity
   and of your hand take seconds on a phone, so they are made away from the page: the first script in index.html starts three
   workers with this file before anything else has arrived, and what they finish lands in BRWORK.out. The page loads this file
   too, for the shapes' measures (BRMAKE.BONES and the rest) and to do a job itself if there are no workers (help, now).
   Nothing here needs three.js or the page. Every job is a generator that stops at each `yield`, so it can be done in small
   pieces; the same numbers go in, so the same pictures and skins come out wherever it runs. */
(function () {
'use strict';
const PAGE = typeof document !== 'undefined', MK = {};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rng = MK.rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- soft shapes ----------
// limb(a, b, ra, rb): from a to b, ra thick at a and rb at b. lump(c, r, turn): an ellipsoid. k: how far it melts into
// what came before; cut: take it away instead. bone: the bone it hangs on.
const limb = (a, b, ra, rb, k, o) => Object.assign({ t: 0, a, b, ra, rb: rb === undefined ? ra : rb, k: k === undefined ? 0.02 : k }, o);
const lump = (c, r, k, o) => Object.assign({ t: 1, c, r, k: k === undefined ? 0.02 : k }, o);
// a place: R turns (three columns), T moves
const put = (M, p) => { const R = M.R, x = p[0], y = p[1], z = p[2]; return [R[0] * x + R[3] * y + R[6] * z + M.T[0], R[1] * x + R[4] * y + R[7] * z + M.T[1], R[2] * x + R[5] * y + R[8] * z + M.T[2]]; };
const times = (A, B) => { const o = []; for (let c = 0; c < 9; c += 3) for (let r = 0; r < 3; r++) o.push(A[r] * B[c] + A[r + 3] * B[c + 1] + A[r + 6] * B[c + 2]); return o; };
function turned(x, y, z) { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return [c * e, a * f + b * e * d, b * f - a * e * d, -c * f, a * e - b * f * d, b * e + a * f * d, d, -b * c, a * c]; }
const HERE = { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], T: [0, 0, 0] };
function ready(list, mats) { // into one space, with a ball round each to skip it by; every shape has the same fields, which is what makes `dist` quick
  return list.map((s) => {
    const M = s.bone !== undefined && mats ? mats[s.bone] : HERE, q = { t: s.t, cut: !!s.cut, k: s.k, w: s.w || 0.016, bone: s.bone === undefined ? -1 : s.bone, ax: 0, ay: 0, az: 0, dx: 0, dy: 0, dz: 0, L: 1, ra: 0, rb: 0, mx: 0, my: 0, mz: 0, R: 0, E0: 1, E1: 0, E2: 0, E3: 0, E4: 1, E5: 0, E6: 0, E7: 0, E8: 1, r0: 1, r1: 1, r2: 1, in: 0 };
    if (s.t === 0) { const a = put(M, s.a), b = put(M, s.b); q.ax = a[0]; q.ay = a[1]; q.az = a[2]; q.dx = b[0] - a[0]; q.dy = b[1] - a[1]; q.dz = b[2] - a[2]; q.L = q.dx ** 2 + q.dy ** 2 + q.dz ** 2 || 1e-9; q.ra = s.ra; q.rb = s.rb; q.mx = (a[0] + b[0]) / 2; q.my = (a[1] + b[1]) / 2; q.mz = (a[2] + b[2]) / 2; q.R = Math.sqrt(q.L) / 2 + Math.max(s.ra, s.rb); }
    else { const c = put(M, s.c), E = times(M.R, turned(...(s.turn || [0, 0, 0]))); q.ax = q.mx = c[0]; q.ay = q.my = c[1]; q.az = q.mz = c[2]; q.R = Math.max(...s.r); q.in = -Math.min(...s.r); [q.r0, q.r1, q.r2] = s.r; [q.E0, q.E1, q.E2, q.E3, q.E4, q.E5, q.E6, q.E7, q.E8] = E; }
    return q;
  });
}
function dist1(s, x, y, z) {
  const px = x - s.ax, py = y - s.ay, pz = z - s.az;
  if (s.t === 0) { let t = (px * s.dx + py * s.dy + pz * s.dz) / s.L; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = px - s.dx * t, qy = py - s.dy * t, qz = pz - s.dz * t; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (s.ra + (s.rb - s.ra) * t); }
  const a = (px * s.E0 + py * s.E1 + pz * s.E2) / s.r0, b = (px * s.E3 + py * s.E4 + pz * s.E5) / s.r1, c = (px * s.E6 + py * s.E7 + pz * s.E8) / s.r2;
  const k0 = Math.sqrt(a * a + b * b + c * c), A = a / s.r0, B = b / s.r1, D = c / s.r2, k1 = Math.sqrt(A * A + B * B + D * D); return k1 < 1e-9 ? s.in : k0 * (k0 - 1) / k1;
}
function dist(P, x, y, z, more) {
  let d = 1;
  for (let i = 0; i < P.length; i++) {
    const s = P[i], e = dist1(s, x, y, z), k = s.k;
    if (s.cut) { const g = d + e, h = k - (g < 0 ? -g : g), m = -e; if (m > d) d = m; if (h > 0) { const j = h / k; d += j * j * k * 0.25; } }
    else { const g = d - e, h = k - (g < 0 ? -g : g); if (e < d) d = e; if (h > 0) { const j = h / k; d -= j * j * k * 0.25; } }
  }
  return more === undefined ? d : more(x, y, z, d);
}
// the skin round a list of shapes, as triangles with cells `u` metres wide. o: more(x, y, z, d) to roughen it,
// look(p, n, ao, near) -> [r, g, b, rough] (linear), bones: how many (then every point gets its weights)
const B = 4, W5 = B + 1, LATER = []; // the blocks after this one that share a point of its edge: the last of them says how deep the point is
for (let k = 0; k < W5; k++) for (let j = 0; j < W5; j++) for (let i = 0; i < W5; i++) { const l = [], e = (v) => v === 0 ? [-1, 0] : v === B ? [0, 1] : [0]; for (const z of e(k)) for (const y of e(j)) for (const x of e(i)) if (z > 0 || (z === 0 && (y > 0 || (y === 0 && x > 0)))) l.push([x, y, z]); LATER.push(l); }
const EA = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], EB = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7], AO = [0.012, 0.03, 0.065];
function* flesh(P, u, o) {
  o = o || {}; const more = o.more, lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const s of P) if (!s.cut) for (let i = 0; i < 3; i++) { const m = i ? i > 1 ? s.mz : s.my : s.mx; lo[i] = Math.min(lo[i], m - s.R - 0.02); hi[i] = Math.max(hi[i], m + s.R + 0.02); }
  const nb = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / u / B)), n = nb.map((q) => q * B + 1), nx = n[0], ny = n[1], F = new Float32Array(nx * ny * n[2]).fill(1), hd = u * B * 0.87, act = [], kind = new Uint8Array(nb[0] * nb[1] * nb[2]);
  // which blocks the skin runs through (1), and which are all inside (2)
  for (let bz = 0; bz < nb[2]; bz++) for (let by = 0; by < nb[1]; by++) for (let bx = 0; bx < nb[0]; bx++) {
    if (!bx) yield;
    const cx = lo[0] + (bx + 0.5) * B * u, cy = lo[1] + (by + 0.5) * B * u, cz = lo[2] + (bz + 0.5) * B * u, near = [], wide = []; let any = false;
    for (const s of P) { const ax = cx - s.mx, ay = cy - s.my, az = cz - s.mz, r = Math.sqrt(ax * ax + ay * ay + az * az) - s.R - hd - s.k; if (r < 0.07) wide.push(s); if (r < 0.012) { near.push(s); if (!s.cut) any = true; } }
    if (!any) continue; const d = dist(near, cx, cy, cz, more); if (d > hd * 1.35 + 0.012) continue; const deep = d < -hd * 1.35 - 0.012, q = bx + nb[0] * (by + nb[1] * bz);
    kind[q] = deep ? 2 : 1; if (!deep) act.push([bx, by, bz, near, wide]);
  }
  let turn = 0;
  for (const [bx, by, bz, near] of act) {
    if (++turn % 4 === 0) yield;
    for (let k = 0, p = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++, p++) {
      let mine = true; for (const [x, y, z] of LATER[p]) { const X = bx + x, Y = by + y, Z = bz + z; if (X >= 0 && Y >= 0 && X < nb[0] && Y < nb[1] && Z < nb[2] && kind[X + nb[0] * (Y + nb[1] * Z)] === 1) { mine = false; break; } }
      if (mine) F[bx * B + i + nx * (by * B + j + ny * (bz * B + k))] = dist(near, lo[0] + (bx * B + i) * u, lo[1] + (by * B + j) * u, lo[2] + (bz * B + k) * u, more);
    }
  }
  for (let bz = 0, q = 0; bz < nb[2]; bz++) for (let by = 0; by < nb[1]; by++) for (let bx = 0; bx < nb[0]; bx++, q++) if (kind[q] === 2) for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0, p = bx * B + nx * (by * B + j + ny * (bz * B + k)); i <= B; i++, p++) if (F[p] === 1) F[p] = -1;
  const id = new Int32Array(F.length).fill(-1), at = [], pos = [], nrm = [], col = [], mat = [], si = [], sw = [], ix = [], sx = 1, sy = nx, sz = nx * ny, OFF = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  turn = 0; for (const [bx, by, bz, near, wide] of act) for (let k = (++turn % 4 || (yield), 0); k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const x = bx * B + i, y = by * B + j, z = bz * B + k, q = x + nx * (y + ny * z); let m = 0; for (let c = 0; c < 8; c++) if (F[q + OFF[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let ax = 0, ay = 0, az = 0, c = 0;
    for (let e = 0; e < 12; e++) { const a = EA[e], b = EB[e]; if ((m >> a & 1) === (m >> b & 1)) continue; const va = F[q + OFF[a]], t = va / (va - F[q + OFF[b]]); ax += mix(a & 1, b & 1, t); ay += mix(a >> 1 & 1, b >> 1 & 1, t); az += mix(a >> 2, b >> 2, t); c++; }
    let px = lo[0] + (x + ax / c) * u, py = lo[1] + (y + ay / c) * u, pz = lo[2] + (z + az / c) * u, gx = 0, gy = 0, gz = 0; const e = u * 0.35;
    for (let r = 0; r < 2; r++) { gx = dist(near, px + e, py, pz, more) - dist(near, px - e, py, pz, more); gy = dist(near, px, py + e, pz, more) - dist(near, px, py - e, pz, more); gz = dist(near, px, py, pz + e, more) - dist(near, px, py, pz - e, more); const g = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= g; gy /= g; gz /= g; if (!r) { const d = clamp(dist(near, px, py, pz, more), -u * 0.4, u * 0.4); px -= gx * d; py -= gy * d; pz -= gz * d; } }
    let ao = 1; for (const h of AO) ao -= Math.max(0, h - dist(wide, px + gx * h, py + gy * h, pz + gz * h, undefined)) / h * 0.3;
    id[q] = at.length; at.push(q); pos.push(px, py, pz); nrm.push(gx, gy, gz); const L = o.look ? o.look([px, py, pz], [gx, gy, gz], clamp(ao, 0, 1), near) : [1, 1, 1, 0.5]; col.push(L[0], L[1], L[2]); mat.push(L[3], 0, L[4] || 0);
    if (o.bones) { const w = new Map(); for (const s of near) if (!s.cut) { const d = Math.exp(-Math.max(0, dist1(s, px, py, pz)) / s.w); w.set(s.bone, Math.max(w.get(s.bone) || 0, d)); } const l = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4); while (l.length < 4) l.push([0, 0]); const t = l.reduce((a, b) => a + b[1], 0) || 1; for (const [b, v] of l) { si.push(b); sw.push(v / t); } }
  }
  yield; const face = (a, b, c, d, flip) => { const p = id[a], q = id[b], r = id[c], s = id[d]; if (p < 0 || q < 0 || r < 0 || s < 0) return; if (flip) ix.push(p, r, q, p, s, r); else ix.push(p, q, r, p, r, s); };
  for (const q of at) { // each grid line the skin crosses has four cells round it
    const x = q % nx, y = (q / nx | 0) % ny, z = q / sz | 0, s = F[q] < 0;
    if (y && z && s !== F[q + sx] < 0) face(q, q - sy, q - sy - sz, q - sz, !s); if (x && z && s !== F[q + sy] < 0) face(q, q - sz, q - sx - sz, q - sx, !s); if (x && y && s !== F[q + sz] < 0) face(q, q - sx, q - sx - sy, q - sy, !s);
  }
  return { pos, nrm, col, mat, si, sw, ix };
}
MK.join = join; function join(list) { // several of the above (or parts with one bone) -> the arrays of one geometry
  const skinned = list.some((m) => m.si && m.si.length), n = list.reduce((a, m) => a + m.pos.length / 3, 0), A = {}; for (const k of ['pos', 'nrm', 'col', 'mat']) { A[k] = new Float32Array(n * 3); let at = 0; for (const m of list) { A[k].set(m[k], at); at += m[k].length; } }
  if (skinned) { A.si = new Uint16Array(n * 4); A.sw = new Float32Array(n * 4); } A.ix = new (n > 65535 ? Uint32Array : Uint16Array)(list.reduce((a, m) => a + m.ix.length, 0));
  let b = 0, q = 0; for (const m of list) { const c = m.pos.length / 3; for (const i of m.ix) A.ix[q++] = i + b; if (skinned) { if (m.si && m.si.length) { A.si.set(m.si, b * 4); A.sw.set(m.sw, b * 4); } else for (let i = 0; i < c; i++) { A.si[(b + i) * 4] = m.bone || 0; A.sw[(b + i) * 4] = 1; } } b += c; }
  return A;
}
function carry(g, M) { const N = { R: M.R, T: [0, 0, 0] }; for (let i = 0; i < g.pos.length; i += 3) { [g.pos[i], g.pos[i + 1], g.pos[i + 2]] = put(M, [g.pos[i], g.pos[i + 1], g.pos[i + 2]]); [g.nrm[i], g.nrm[i + 1], g.nrm[i + 2]] = put(N, [g.nrm[i], g.nrm[i + 1], g.nrm[i + 2]]); } }

// ---------- the entity: its bones ----------
// [name, what it hangs on, x, y, z]. MOUTH: the mouth line, in the head's space. The shapes are laid out standing straight
// with the arms held away from the body (OUT)
const HIP = 1.38, MOUTH = -0.075, HEAD = [0, 0.5, -0.02], TH = 0.7, SH = HIP - TH - 0.045, UA = 0.79, FA = 0.83, OUT = { armL: -0.62, armR: 0.62 }, BONES = [['hip', '', 0, HIP, 0]];
for (const [s, n] of [[-1, 'L'], [1, 'R']]) BONES.push(['leg' + n, '', s * 0.09, HIP, 0], ['knee' + n, 'leg' + n, 0, -TH, 0], ['foot' + n, 'knee' + n, 0, -SH, 0]);
BONES.push(['upper', '', 0, HIP, 0]);
for (const [s, n] of [[-1, 'L'], [1, 'R']]) BONES.push(['arm' + n, 'upper', s * 0.2, 0.92, 0], ['elbow' + n, 'arm' + n, 0, -UA, 0], ['hand' + n, 'elbow' + n, 0, -FA, 0]);
BONES.push(['neck', 'upper', 0, 0.96, -0.02], ['head', 'neck', ...HEAD]);
const ID = (n) => BONES.findIndex((b) => b[0] === n), M = []; for (const [n, p, x, y, z] of BONES) { const q = p ? M[ID(p)] : HERE; M.push({ R: times(q.R, turned(0, 0, OUT[n] || 0)), T: put(q, [x, y, z]) }); }
Object.assign(MK, { HIP, MOUTH, HEAD, BONES, OUT });

// ---------- its body ----------
function* body(o) {
  const u = o.coarse ? 1.5 : 1, S = [], on = (n, ...l) => { for (const s of l) { s.bone = ID(n); S.push(s); } };
  // pelvis: a bowl of bone under tight skin
  on('hip', limb([-0.055, 0.0, 0.01], [0.055, 0.0, 0.01], 0.05, 0.05, 0.03), limb([-0.045, 0.02, -0.03], [-0.1, 0.085, 0.015], 0.018, 0.022, 0.03), limb([0.045, 0.02, -0.03], [0.1, 0.085, 0.015], 0.018, 0.022, 0.03), lump([0, 0.06, 0.055], [0.05, 0.06, 0.03], 0.04));
  // belly, ribs, breastbone, collar bones, shoulder blades and a spine you can count
  on('upper', limb([0, 0.02, 0.02], [0, 0.42, 0.03], 0.052, 0.058, 0.05), lump([0, 0.66, 0.012], [0.128, 0.25, 0.088], 0.07), lump([0, 0.80, 0.02], [0.15, 0.12, 0.075], 0.05), limb([0, 0.52, -0.066], [0, 0.88, -0.05], 0.014, 0.018, 0.03),
    limb([-0.012, 0.915, -0.048], [-0.19, 0.945, -0.012], 0.0125, 0.013, 0.018), limb([0.012, 0.915, -0.048], [0.19, 0.945, -0.012], 0.0125, 0.013, 0.018), lump([-0.088, 0.78, 0.082], [0.052, 0.1, 0.016], 0.025, { turn: [0.1, 0.35, -0.2] }), lump([0.088, 0.78, 0.082], [0.052, 0.1, 0.016], 0.025, { turn: [0.1, -0.35, 0.2] }),
    limb([-0.045, 0.99, 0.0], [-0.17, 0.93, 0.02], 0.022, 0.02, 0.05), limb([0.045, 0.99, 0.0], [0.17, 0.93, 0.02], 0.022, 0.02, 0.05), lump([0, 0.36, -0.075], [0.075, 0.13, 0.05], 0.05, { cut: true }), lump([-0.085, 0.95, 0.004], [0.075, 0.016, 0.03], 0.02, { turn: [0, 0, 0.12] }), lump([0.085, 0.95, 0.004], [0.075, 0.016, 0.03], 0.02, { turn: [0, 0, -0.12] }));
  for (let i = 0; i < 19; i++) { const y = 0.03 + i * 0.05, z = 0.062 + 0.045 * Math.sin(clamp((y - 0.25) / 0.75, 0, 1) * 2.4); on('upper', lump([0, y, z], [0.012, 0.0145, 0.018], 0.014)); }
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    // arms: bone, a string of muscle, big joints
    on('arm' + n, lump([0, 0.0, 0], [0.04, 0.046, 0.042], 0.035), limb([0, 0, 0], [0, -UA, 0], 0.024, 0.017, 0.02), lump([s * 0.004, -0.24, -0.014], [0.027, 0.17, 0.027], 0.02), lump([0, -0.36, 0.014], [0.022, 0.2, 0.022], 0.02), lump([0, -UA, 0.006], [0.027, 0.034, 0.03], 0.018));
    on('elbow' + n, limb([-0.009, 0, 0], [-0.011, -FA, 0], 0.017, 0.0115, 0.012), limb([0.009, 0, 0.004], [0.012, -FA, 0], 0.016, 0.0115, 0.012), lump([0, -0.17, -0.006], [0.028, 0.16, 0.024], 0.02), lump([s * 0.012, -FA + 0.012, 0.004], [0.017, 0.02, 0.017], 0.012));
    // legs
    on('leg' + n, lump([s * 0.012, 0.0, 0.0], [0.05, 0.06, 0.055], 0.04), limb([0, 0, 0], [0, -TH, 0], 0.04, 0.024, 0.03), lump([0, -0.25, -0.02], [0.038, 0.22, 0.036], 0.025), lump([0, -0.3, 0.02], [0.034, 0.24, 0.034], 0.025), lump([0, -TH, -0.012], [0.034, 0.042, 0.035], 0.02));
    on('knee' + n, limb([0, 0, 0], [0, -SH, 0], 0.026, 0.016, 0.02), lump([0, -0.18, 0.024], [0.029, 0.15, 0.03], 0.025), lump([0, -SH + 0.01, 0], [0.028, 0.022, 0.025], 0.015));
  }
  on('neck', limb([0, -0.02, 0.012], [0, 0.34, 0.004], 0.034, 0.027, 0.035, { w: 0.04 }), limb([-0.028, -0.03, -0.012], [-0.012, 0.36, -0.012], 0.0095, 0.008, 0.012), limb([0.028, -0.03, -0.012], [0.012, 0.36, -0.012], 0.0095, 0.008, 0.012), limb([0, 0.02, -0.028], [0, 0.34, -0.022], 0.0085, 0.0085, 0.012)); for (let i = 0; i < 7; i++) on('neck', lump([0, 0.0 + i * 0.052, 0.036 - i * 0.002], [0.01, 0.013, 0.014], 0.012));
  on('head', limb([0, -0.10, 0.035], [0, 0.03, 0.07], 0.03, 0.05, 0.06, { w: 0.055 }));
  const BODY = ready(S, M), ribs = (x, y, z, d) => { // ribs show through the chest
    const Y = y - HIP; if (Y < 0.42 || Y > 0.93 || Math.abs(x) > 0.17) return d; const m = step(0.42, 0.5, Y) * (1 - step(0.84, 0.92, Y)) * step(0.012, 0.045, Math.abs(x) + Math.max(0, z) * 0.4) * (1 - step(0.13, 0.16, Math.abs(x))); const w = Math.sin((Y + Math.abs(x) * 0.42 - z * 0.5) * 6.2832 / 0.056); return d - w * 0.0042 * m; };
  const dark = (p, n, ao) => { const k = 0.30 + 0.70 * ao; return [0.0088 * k, 0.0074 * k, 0.0066 * k, 0.46]; };
  const parts = [yield* flesh(BODY, 0.0145 * u, { more: ribs, look: dark, bones: BONES.length })];

  // hands: a narrow palm and fingers far too long, each with its knuckles and a dirty nail
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    const H = [limb([-0.006, 0.02, 0], [-0.008, -0.03, 0], 0.012, 0.012, 0.012), limb([0.007, 0.02, 0], [0.008, -0.03, 0], 0.012, 0.012, 0.012), lump([0, -0.075, 0], [0.033, 0.055, 0.0125], 0.02)];
    for (let f = 0; f < 4; f++) { const x = (f - 1.5) * 0.0175, sp = (f - 1.5) * 0.16, l = [0.105, 0.125, 0.12, 0.092][f], c = [0.12, 0.34, 0.62]; let p = [x * 0.7, -0.08, 0.002], q = [x, -0.118, -0.004]; H.push(limb(p, q, 0.0085, 0.0082, 0.01)); let a = 0.1 + f * 0.03; for (let j = 0; j < 3; j++) { a += c[j] * 0.55; const L = l * [1, 0.72, 0.6][j], e = [q[0] + Math.sin(sp) * L * (1 - j * 0.45), q[1] - Math.cos(a) * L, q[2] - Math.sin(a) * L]; H.push(lump(q, [0.0092 - j * 0.0012, 0.0098, 0.0098 - j * 0.0012], 0.006), limb(q, e, 0.0066 - j * 0.0011, j === 2 ? 0.0022 : 0.0058 - j * 0.0011, 0.006)); q = e; } }
    { let q = [s * -0.024, -0.05, -0.004]; for (const e of [[s * -0.05, -0.1, -0.03], [s * -0.056, -0.155, -0.052], [s * -0.05, -0.2, -0.078]]) { H.push(limb(q, e, 0.0085, 0.006, 0.008), lump(e, [0.0076, 0.0076, 0.0076], 0.006)); q = e; } H.push(limb(q, [q[0], q[1] - 0.03, q[2] - 0.016], 0.005, 0.0018, 0.005)); }
    const g = yield* flesh(ready(H), 0.0056 * u, { look: (p, nn, ao) => { const k = 0.35 + 0.65 * ao, t = step(-0.2, -0.36, p[1]); return [mix(0.0088, 0.034, t) * k, mix(0.0074, 0.026, t) * k, mix(0.0066, 0.018, t) * k, mix(0.46, 0.3, t)]; } }); g.bone = ID('hand' + n); carry(g, M[g.bone]); parts.push(g);
    const Ft = [limb([0, 0.02, 0.0], [0, -0.012, -0.02], 0.02, 0.022, 0.02), lump([0, -0.022, 0.028], [0.022, 0.02, 0.03], 0.02), limb([0, -0.014, -0.02], [0, -0.032, -0.11], 0.02, 0.015, 0.02), limb([0.012, -0.02, -0.03], [0.02, -0.034, -0.12], 0.012, 0.011, 0.012), limb([-0.012, -0.02, -0.03], [-0.02, -0.034, -0.12], 0.012, 0.011, 0.012)];
    for (let f = 0; f < 5; f++) { const x = (f - 2) * 0.014, L = 0.07 + (f === (s > 0 ? 0 : 4) ? 0.02 : 0) - Math.abs(f - 2) * 0.004, k = [x * 1.5, -0.026, -0.12 - L * 0.5], e = [x * 1.8, -0.038, -0.12 - L]; Ft.push(limb([x, -0.032, -0.11], k, 0.0085, 0.0078, 0.008), limb(k, e, 0.0078, 0.004, 0.006)); }
    const h = yield* flesh(ready(Ft), 0.0085 * u, { look: dark }); h.bone = ID('foot' + n); carry(h, M[h.bone]); parts.push(h);
  }
  return join(parts);
}

// ---------- its head and jaw ----------
// grey dead skin in the middle of the face, black at its edges; the sockets weep black, the cheeks have torn from the
// corners of the mouth
const EY = [[-0.044, 0.060], [0.043, 0.040]];
const paint = (p, n, ao) => {
  const [x, y, z] = p, front = step(0.03, -0.06, z), r = Math.hypot(x / 0.092, (y - 0.03) / 0.15), g = front * (1 - step(0.5, 1.08, r)); let a = mix(0.013, 0.24, g) * (0.18 + 0.82 * Math.pow(ao, 1.6)), red = 0;
  for (const [ex, ey] of EY) { const dx = x - ex, dy = y - ey; a *= 1 - 0.93 * Math.exp(-(dx * dx / 0.00095 + dy * dy / 0.00085)); if (dy < 0) for (const [q, w, l] of [[-0.012, 0.0032, 0.11], [0.002, 0.0045, 0.15], [0.013, 0.003, 0.08]]) { const e = (dx - q - Math.sin(y * 60 + q * 900) * 0.0025) / w; a *= 1 - 0.9 * Math.exp(-e * e) * step(-l, -l * 0.35, dy) * front; } }
  { const dx = x - 0.001, dy = y - 0.006; a *= 1 - 0.85 * Math.exp(-(dx * dx / 0.00042 + dy * dy / 0.0005)) * front; } red = step(-0.045, -0.072, y) * front * 0.7; a *= 1 - 0.55 * step(-0.05, -0.078, y); return [a * (1 + red * 0.5), a * (0.94 - red * 0.42), a * (0.80 - red * 0.42), 0.36, 0];
};
const HD = [lump([0, 0.125, 0.045], [0.094, 0.122, 0.145], 0.03), lump([0, 0.165, 0.125], [0.078, 0.088, 0.105], 0.06), lump([0, 0.03, -0.04], [0.07, 0.115, 0.062], 0.04),
  limb([-0.07, 0.098, -0.07], [-0.014, 0.088, -0.103], 0.016, 0.0135, 0.018), limb([0.07, 0.083, -0.07], [0.014, 0.08, -0.103], 0.016, 0.0135, 0.018), limb([-0.076, 0.016, 0.01], [-0.045, -0.002, -0.086], 0.0115, 0.0145, 0.022), limb([0.076, 0.002, 0.01], [0.045, -0.012, -0.086], 0.0115, 0.0145, 0.022),
  limb([0, 0.082, -0.1], [0.002, 0.034, -0.11], 0.008, 0.007, 0.014), lump([0, -0.044, -0.066], [0.061, 0.036, 0.047], 0.02), limb([-0.075, 0.0, 0.05], [-0.07, -0.06, 0.06], 0.014, 0.012, 0.025), limb([0.075, 0.0, 0.05], [0.07, -0.06, 0.06], 0.014, 0.012, 0.025), limb([0, 0.0, 0.085], [0, -0.035, 0.065], 0.055, 0.045, 0.05),
  lump([-0.118, 0.075, -0.03], [0.036, 0.045, 0.06], 0.035, { cut: true }), lump([0.118, 0.075, -0.03], [0.036, 0.045, 0.06], 0.035, { cut: true }), lump([-0.095, -0.043, -0.035], [0.036, 0.032, 0.05], 0.02, { cut: true }), lump([0.095, -0.05, -0.035], [0.036, 0.03, 0.05], 0.02, { cut: true }),
  lump([EY[0][0], EY[0][1] - 0.002, -0.104], [0.030, 0.028, 0.05], 0.010, { cut: true, turn: [0, 0, 0.35] }), lump([EY[1][0], EY[1][1] - 0.002, -0.104], [0.027, 0.0235, 0.05], 0.010, { cut: true, turn: [0, 0, -0.4] }),
  limb([-0.003, 0.030, -0.114], [-0.0125, -0.006, -0.103], 0.005, 0.0105, 0.005, { cut: true }), limb([0.008, 0.026, -0.114], [0.0135, -0.010, -0.103], 0.005, 0.0105, 0.005, { cut: true }), lump([0, MOUTH - 0.055, -0.03], [0.09, 0.055, 0.115], 0.008, { cut: true })];
const wrinkle = (x, y, z, d) => d + Math.sin(x * 210 + y * 60) * Math.sin(y * 190) * 0.0005;
const JD = []; for (const s of [-1, 1]) JD.push(limb([s * 0.060, 0.022, 0.006], [s * 0.066, -0.034, -0.03], 0.0085, 0.0145, 0.015), limb([s * 0.066, -0.034, -0.03], [s * 0.046, -0.032, -0.125], 0.0145, 0.0125, 0.015), limb([s * 0.046, -0.032, -0.125], [0, -0.034, -0.158], 0.0125, 0.0145, 0.015));
JD.push(limb([0, -0.042, -0.152], [0.002, -0.066, -0.146], 0.018, 0.013, 0.024), lump([0, -0.046, -0.085], [0.05, 0.012, 0.075], 0.02), limb([-0.05, -0.05, -0.05], [0, -0.062, -0.13], 0.009, 0.008, 0.02), limb([0.05, -0.05, -0.05], [0, -0.062, -0.13], 0.009, 0.008, 0.02));
const chin = (p, n, ao) => { const g = step(-0.06, -0.14, p[2]) * (1 - step(0.02, 0.062, Math.abs(p[0]))), i = step(0.2, 0.8, n[1]); const a = mix(0.012, 0.13, g) * (0.15 + 0.85 * ao * ao) * (1 - 0.8 * i); return [a * (1 + i * 0.3), a * (0.92 - i * 0.55), a * (0.78 - i * 0.5), 0.34]; };
const growJaw = function* (u) { return [yield* flesh(ready(JD), 0.0066 * u, { look: chin }), yield* flesh(ready([limb([0, -0.034, -0.03], [0.004, -0.028, -0.09], 0.016, 0.0135, 0.02), limb([0.004, -0.028, -0.09], [0.012, -0.022, -0.138], 0.0125, 0.006, 0.015)]), 0.008 * u, { look: (p, n, ao) => [0.040 * ao, 0.011 * ao, 0.010 * ao, 0.22] })]; };
// teeth: curved needles in a gum, uneven, some missing, a few far too long
const teeth = function* (up, seed, u) {
  const r = rng(seed), out = { pos: [], nrm: [], col: [], mat: [], ix: [], si: [], sw: [] }, N = 21, arc = (t) => { const a = (t - 0.5) * 2.5; return up ? [Math.sin(a) * 0.048, MOUTH + 0.013, -0.052 - Math.cos(a) * 0.040] : [Math.sin(a) * 0.05, -0.022, -0.112 - Math.cos(a) * 0.05]; };
  const ring = (c, w, ax, q, m) => { for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832, nx = Math.cos(a), nz = Math.sin(a); out.pos.push(c[0] + nx * w, c[1], c[2] + nz * w); out.nrm.push(nx, 0.15 * ax, nz); out.col.push(...q); out.mat.push(m, 0, 0); } };
  for (let i = 0; i < N; i++) { if (r() < 0.1) continue; const t = (i + 0.5 + (r() - 0.5) * 0.5) / N, c = arc(t), mid = 1 - Math.abs(t - 0.5) * 2, L = (0.022 + r() * 0.016 + (r() < 0.24 ? 0.022 + r() * 0.012 : 0)) * (0.65 + 0.5 * mid), w = 0.0042 + r() * 0.0022, dir = up ? -1 : 1, bx = (r() - 0.5) * 0.35, bz = up ? 0.35 : 0.2 + r() * 0.2, b = out.pos.length / 3; for (let j = 0; j < 4; j++) { const f = [0, 0.35, 0.72, 1][j], y = dir * L * f; ring([c[0] + bx * L * f * f, c[1] + y - dir * 0.004, c[2] + bz * L * f * f], w * [1.1, 0.95, 0.55, 0.06][j], dir, [[0.10, 0.045, 0.025], [0.24, 0.19, 0.10], [0.34, 0.30, 0.19], [0.42, 0.38, 0.27]][j], 0.24); }
    for (let j = 0; j < 3; j++) for (let k = 0; k < 6; k++) { const a = b + j * 6 + k, c1 = b + j * 6 + (k + 1) % 6; if (up) out.ix.push(a, a + 6, c1, c1, a + 6, c1 + 6); else out.ix.push(a, c1, a + 6, c1, c1 + 6, a + 6); } }
  const G = []; for (let i = 0; i < 12; i++) G.push(limb(arc(i / 12), arc((i + 1) / 12), 0.0068, 0.0068, 0.006)); const g = yield* flesh(ready(G), 0.0058 * u, { look: (p, n, ao) => [0.024 * ao, 0.0075 * ao, 0.0065 * ao, 0.24] }); return [out, g];
};
function* head(o) { const u = o.coarse ? 1.5 : 1; return join([yield* flesh(ready(HD), 0.0066 * u, { more: wrinkle, look: paint }), ...yield* teeth(true, 51, u)]); }
function* jaw(o) { const u = o.coarse ? 1.5 : 1; return join([...yield* growJaw(u), ...yield* teeth(false, 77, u)]); }
MK.EY = EY;

// ---------- your hand on the flashlight ----------
// the hand: the palm on the right of the barrel, four fingers under it and up the left side, the thumb along the top
function* hand() {
  const H = [lump([0.030, -0.004, 0.004], [0.0165, 0.031, 0.046], 0.012), limb([0.031, -0.012, 0.035], [0.05, -0.034, 0.12], 0.0245, 0.0225, 0.03), limb([0.035, 0.012, 0.03], [0.036, -0.022, -0.03], 0.012, 0.013, 0.02)], tips = [];
  const zs = [-0.036, -0.0135, 0.009, 0.030], ln = [0.95, 1.04, 1.0, 0.86];
  for (let f = 0; f < 4; f++) { const z = zs[f], L = ln[f], p = [[0.037, -0.020, z], [0.011, -0.0335, z - 0.002], [-0.0225 * L, -0.021, z - 0.004], [-0.0265, 0.006 * L - 0.001, z - 0.006]], R = [0.0108, 0.0098, 0.0092, 0.0078]; for (let j = 0; j < 3; j++) H.push(limb(p[j], p[j + 1], R[j], R[j + 1], 0.004), lump(p[j], [R[j] * 1.08, R[j] * 1.08, R[j] * 1.02], 0.004)); tips.push([p[3], [-1, 0.25, 0]]); }
  H.push(limb([0.034, 0.012, 0.045], [0.0225, 0.029, 0.012], 0.0155, 0.0125, 0.012), limb([0.0225, 0.029, 0.012], [0.004, 0.0295, -0.031], 0.0118, 0.0088, 0.006), lump([0.0225, 0.029, 0.012], [0.0126, 0.012, 0.0126], 0.005)); tips.push([[0.004, 0.0295, -0.031], [0.1, 1, 0]]);
  const SK = [0.36, 0.20, 0.125], look = (p, n, ao) => { let c = SK.map((q, i) => q * mix([0.45, 0.32, 0.28][i], 1, ao)), r = 0.5; for (const [t, d] of tips) { const x = p[0] - t[0], y = p[1] - t[1], z = p[2] - t[2], a = d[0] ? Math.hypot(y / 0.0062, z / 0.0052) : Math.hypot(x / 0.0058, (z - 0.001) / 0.0075), up = n[0] * d[0] + n[1] * d[1]; if (up > 0.45 && Math.hypot(x, y, z) < 0.014) { const k1 = 1 - step(0.8, 1.05, a), rim = step(0.7, 1.0, a) * (1 - step(1.05, 1.35, a)); c = c.map((q, i) => mix(q, [0.52, 0.33, 0.24][i], k1) * (1 - rim * 0.35)); r = mix(r, 0.25, k1); } } return [c[0], c[1], c[2], r]; };
  const crease = (x, y, z, d) => d + Math.sin(z * 520 + y * 300) * Math.sin(x * 430) * 0.00012;
  return join([yield* flesh(ready(H), 0.0038, { look, more: crease })]);
}

// ---------- pictures: colour and relief side by side ----------
// sheet(size, draw) -> { map, nr }: the points of both, bottom row first; nr holds the slope (r, g), roughness (b), height (a).
// only: 1 just the colours, 2 just the relief (the carpet's two halves are made side by side: the drawing goes through all the
// same random numbers, but one of its two canvases is a stand-in that does nothing)
const NIL = {}; for (const n of ['fillRect', 'beginPath', 'ellipse', 'fill', 'getImageData']) NIL[n] = () => {};
function* sheet(size, draw, only) {
  const mk = () => { const c = PAGE ? document.createElement('canvas') : new OffscreenCanvas(size, size); c.width = c.height = size; return c.getContext('2d', { willReadFrequently: true }); }, g = only === 2 ? NIL : mk(), h = only === 1 ? NIL : mk(), all = { size };
  h.fillStyle = 'rgb(128,128,180)'; h.fillRect(0, 0, size, size);
  const paint = draw(g, h, size); let r; while (!(r = paint.next()).done) if (PAGE) { g.getImageData(0, 0, 1, 1); h.getImageData(0, 0, 1, 1); yield; } // (reading a dot makes it paint what it has noted down so far)
  if (h !== NIL) { const k = r.value, I = h.getImageData(0, 0, size, size).data, O = new Uint8Array(size * size * 4), w = size - 1;
  for (let y = 0; y < size; y++) { if (y % 32 === 0) yield; for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, l = I[(y * size + ((x - 1) & w)) * 4], r = I[(y * size + ((x + 1) & w)) * 4], u = I[(((y - 1) & w) * size + x) * 4], d = I[(((y + 1) & w) * size + x) * 4];
    const o = ((size - 1 - y) * size + x) * 4; O[o] = Math.max(0, Math.min(255, 128 + (l - r) * k)); O[o + 1] = Math.max(0, Math.min(255, 128 + (d - u) * k)); O[o + 2] = I[i + 2]; O[o + 3] = I[i];
  } } all.nr = O; }
  if (g !== NIL) { yield; const C = g.getImageData(0, 0, size, size).data, map = all.map = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) map.set(C.subarray(y * size * 4, (y + 1) * size * 4), (size - 1 - y) * size * 4); }
  return all;
}
function* noise() { // four different cloudy patterns that repeat
  const S = 128, O = new Uint8Array(S * S * 4), r = rng(5);
  for (let c = 0; c < 4; c++) {
    const F = new Float32Array(S * S);
    for (let o = 0, f = c === 3 ? 3 : 4, a = 0.5; o < 5; o++, f *= 2, a *= c === 3 ? 0.35 : 0.55) {
      yield;
      const L = new Float32Array(f * f); for (let i = 0; i < L.length; i++) L[i] = r();
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const fx = x / S * f, fy = y / S * f, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), x1 = (x0 + 1) % f, y1 = (y0 + 1) % f;
        F[y * S + x] += a * ((L[y0 * f + x0] * (1 - sx) + L[y0 * f + x1] * sx) * (1 - sy) + (L[y1 * f + x0] * (1 - sx) + L[y1 * f + x1] * sx) * sy);
      }
    }
    let lo = 9, hi = -9; for (const v of F) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < F.length; i++) O[i * 4 + c] = (F[i] - lo) / (hi - lo) * 255;
  }
  return { noise: O };
}
function* specks(g, S, n, r, dark, light, z) { for (let i = 0; i < n; i++) { if (i % 1500 === 0) yield; g.fillStyle = r() < 0.5 ? `rgba(40,30,5,${r() * dark})` : `rgba(255,248,215,${r() * light})`; g.fillRect(r() * S | 0, r() * S | 0, 1 + (r() * z | 0), 1 + (r() * z | 0)); } }
// wallpaper, 2 m wide and 3 m tall: broad and narrow stripes, a stack of small folded leaves pressed into every other
// one, and a seam between the strips every half metre
function* paper(g, h, S) {
  const r = rng(7), q = S / 4;
  g.fillStyle = '#c8b978'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) {
    const x = i * q; yield;
    g.fillStyle = 'rgba(255,246,205,.17)'; g.fillRect(x + q * 0.09, 0, q * 0.36, S); g.fillStyle = 'rgba(105,82,12,.13)'; g.fillRect(x + q * 0.55, 0, q * 0.36, S);
    for (const t of [0.07, 0.46, 0.53, 0.92]) { g.fillStyle = 'rgba(112,86,14,.34)'; g.fillRect(x + q * t, 0, S / 380, S); h.fillStyle = 'rgb(108,108,180)'; h.fillRect(x + q * t, 0, S / 380, S); }
    h.fillStyle = 'rgb(134,134,165)'; h.fillRect(x + q * 0.09, 0, q * 0.36, S);
    for (const [cx, w, a] of [[0.27, 0.095, 0.26], [0.73, 0.055, 0.2]]) for (let k = 0; k < 40; k++) { // the leaves (canvas y runs down 3 m, x across 2 m)
      const y = (k + (cx > 0.5 ? 0.5 : 0)) * S / 40, X = x + q * cx, W = q * w, hh = S / 40;
      for (const s of [-1, 1]) for (const [ctx, st] of [[g, `rgba(118,90,14,${a})`], [h, 'rgb(160,160,150)']]) { ctx.fillStyle = st; ctx.beginPath(); ctx.moveTo(X + s * W * 0.06, y + hh * 0.86); ctx.quadraticCurveTo(X + s * W * 1.1, y + hh * 0.62, X + s * W, y + hh * 0.08); ctx.quadraticCurveTo(X + s * W * 0.2, y + hh * 0.3, X + s * W * 0.06, y + hh * 0.86); ctx.fill(); }
      g.fillStyle = `rgba(255,246,200,${a * 0.5})`; g.fillRect(X - S / 900, y + hh * 0.1, S / 450, hh * 0.5);
    }
  }
  yield; for (let i = 0; i < 260; i++) { // fibres in the paper
    g.strokeStyle = r() < 0.5 ? 'rgba(90,70,14,.10)' : 'rgba(255,248,210,.12)'; g.lineWidth = 1; const x = r() * S, y = r() * S, a = r() * 6.3, l = 6 + r() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.7); g.stroke();
  }
  yield* specks(g, S, 26000, r, 0.10, 0.09, 2);
  for (let i = 0; i < 9000; i++) { if (i % 1500 === 0) yield; const v = 118 + r() * 20 | 0; h.fillStyle = `rgba(${v},${v},180,.5)`; h.fillRect(r() * S | 0, r() * S | 0, 2, 2); }
  for (let i = 0; i < 4; i++) { const x = (i * q + S - 1) % S; g.fillStyle = 'rgba(70,52,8,.5)'; g.fillRect(x, 0, 2, S); g.fillStyle = 'rgba(255,248,215,.28)'; g.fillRect((x + 2) % S, 0, 1.5, S); h.fillStyle = 'rgb(70,70,200)'; h.fillRect(x, 0, 2, S); }
  return 1.1;
}
// carpet, 2 m square: cut pile, thousands of tufts each lit from one side
function* carpet(g, h, S) {
  const r = rng(11); g.fillStyle = '#7f6f45'; g.fillRect(0, 0, S, S); h.fillStyle = 'rgb(70,70,240)'; h.fillRect(0, 0, S, S);
  const P = ['#8f7d4d', '#887647', '#978553', '#7f6e41', '#9f8d5b', '#77673c'];
  for (let i = 0; i < 36000; i++) {
    if (i % 250 === 0) yield;
    const x = r() * S, y = r() * S, w = S / 1024 * (2.2 + r() * 2), v = 90 + r() * 120 | 0, a = r() * 3.14, dx = Math.cos(a) * w * 0.7, dy = Math.sin(a) * w * 0.7;
    g.fillStyle = P[r() * 6 | 0]; g.beginPath(); g.ellipse(x, y, w * 1.25, w * 0.85, a, 0, 7); g.fill();
    h.fillStyle = `rgb(${v},${v},240)`; h.beginPath(); h.ellipse(x, y, w * 1.25, w * 0.85, a, 0, 7); h.fill();
    if (i & 1) { g.fillStyle = 'rgba(255,240,190,.13)'; g.fillRect(x + dx, y + dy, 1.6, 1.6); }
  }
  yield* specks(g, S, 9000, r, 0.25, 0.12, 2);
  return 0.85;
}
// ceiling, four tiles of 67 cm: mineral board with pinholes and worm tracks, in a white metal grid
function* board(g, h, S) {
  const r = rng(23), q = S / 2, b = S * 0.0095; g.fillStyle = '#d8cfae'; g.fillRect(0, 0, S, S); h.fillStyle = 'rgb(150,150,235)'; h.fillRect(0, 0, S, S);
  yield* specks(g, S, 16000, r, 0.10, 0.12, 2);
  for (let i = 0; i < 5200; i++) { if (i % 400 === 0) yield; const x = r() * S, y = r() * S, w = 0.8 + r() * 1.5; g.fillStyle = `rgba(66,54,24,${0.35 + r() * 0.4})`; g.beginPath(); g.arc(x, y, w, 0, 7); g.fill(); h.fillStyle = 'rgb(84,84,240)'; h.beginPath(); h.arc(x, y, w, 0, 7); h.fill(); }
  for (let i = 0; i < 620; i++) { // worm tracks
    if (i % 100 === 0) yield;
    let x = r() * S, y = r() * S, a = r() * 6.3; const n = 2 + r() * 6, w = 1.2 + r() * 2.2;
    for (const [c, st] of [[g, `rgba(74,60,28,${0.3 + r() * 0.3})`], [h, 'rgb(74,74,240)']]) { c.strokeStyle = st; c.lineWidth = w; c.lineCap = 'round'; }
    g.beginPath(); h.beginPath(); g.moveTo(x, y); h.moveTo(x, y); for (let k = 0; k < n; k++) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * 5; y += Math.sin(a) * 5; g.lineTo(x, y); h.lineTo(x, y); } g.stroke(); h.stroke();
  }
  for (let i = 0; i <= 2; i++) for (const v of [0, 1]) { // the grid stands a little below the boards
    const bar = (c, st, o, w) => { c.fillStyle = st; if (v) c.fillRect(0, i * q + o, S, w); else c.fillRect(i * q + o, 0, w, S); };
    bar(g, 'rgba(50,38,12,.55)', -b * 1.7, b * 3.4); bar(h, 'rgb(96,96,235)', -b * 1.7, b * 3.4); bar(g, '#cfc7ab', -b, b * 2); bar(h, 'rgb(205,205,110)', -b, b * 2); bar(g, 'rgba(90,76,40,.25)', b * 0.55, b * 0.45);
  }
  return 1.6;
}

// ---------- who makes it ----------
const JOBS = { noise, paper: (o) => sheet(o.size, paper), carpet: (o) => sheet(o.size, carpet, 1), pile: (o) => sheet(o.size, carpet, 2), board: (o) => sheet(o.size, board), hand, head, jaw, body };
if (!PAGE) { // in a worker: one job after the other, each handed over as soon as it is done (null: this browser can't paint here)
  self.onmessage = (e) => { for (const j of e.data.jobs) { let out = null; try { const g = JOBS[j](e.data.o); let r; do r = g.next(); while (!r.done); out = r.value; } catch (x) {} self.postMessage({ job: j, out }, out ? Object.values(out).filter((v) => v.buffer).map((v) => v.buffer) : []); } };
  return;
}
// On the page. get(job): what is finished, or undefined. help(ms): where the workers can't or don't, work on what is missing for
// about that long. now(job): finish it here and now.
const K = window.BRWORK || (window.BRWORK = { o: { size: 512, coarse: true }, out: {}, lost: true, heard: 0, stop() {} }), begun = {};
const doing = (j) => begun[j] || (begun[j] = JOBS[j](K.o)), keep = (j, out) => { if (!K.out[j]) K.out[j] = out; delete begun[j]; return K.out[j]; };
MK.get = (j) => K.out[j] || undefined;
MK.now = (j) => { if (K.out[j]) return K.out[j]; const g = doing(j); let r; do r = g.next(); while (!r.done); return keep(j, r.value); };
MK.help = (ms) => {
  if (!K.lost && performance.now() - K.heard > 15000) K.lost = true; if (K.lost) K.stop(); const end = performance.now() + ms;
  for (const j in JOBS) while (!K.out[j] && (K.lost || K.out[j] === null)) { if (performance.now() >= end) return; const r = doing(j).next(); if (r.done) keep(j, r.value); }
};
window.BRMAKE = MK;
})();
