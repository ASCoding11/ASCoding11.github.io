/*
 * Longspur: the animals. This file began as a copy of Long Hunt's animals (../longhunt/js/animals.js) and the two are now
 * separate: change either without the other. What is added here is at "Longspur's own": horses (plain or saddled, five
 * coats), longhorn cattle, bison, the coyote and the jackrabbit, and the material now takes this game's haze and land
 * shadows (LS.gfx.inject) instead of Long Hunt's fog.
 *
 * Every animal is made here in code: a skin lofted over cross-sections from rump to nose, four legs, ears, horns and tail,
 * joined into ONE skinned mesh (one draw call) on 23 bones. Rig poses it (walk, trot, gallop, graze, look up, lie down)
 * with the feet placed by inverse kinematics, so hooves don't slide.
 *
 *   LS.makeAnimals(THREE, MK) -> { KINDS, model(kind, low), Rig, BirdRig, U }     U: the uniforms every animal shares
 *
 * An animal faces +z, stands on y = 0, and its own left is +x. Sizes are metres.
 * Rings of the body: B(z, top, bottom, half width, k, square) or N(z, y, angle, up, down, half width, k, square), where k says
 * which bones move that ring (0 hips, 1 chest, 2 neck, 3 upper neck, 4 head, 5 and 6 trunk) and may lie between two.
 * Rings of a leg: [y, z, front, back, half width, k, x] with k 0 body, 1 upper, 2 lower, 3 foot.
 */
(function () {
'use strict';
const LS = window.LS;
LS.makeAnimals = function (T, MK) {
const PI = Math.PI, TAU = PI * 2, RAD = PI / 180, { clamp, lerp, smooth, mix } = MK;
const BN = ['root', 'chest', 'neck', 'neck2', 'head', 'tr1', 'tr2', 'tail', 'tail2', 'earL', 'earR',
  'fUL', 'fLL', 'fFL', 'fUR', 'fLR', 'fFR', 'hUL', 'hML', 'hLL', 'hUR', 'hMR', 'hLR'];
const BI = {}; BN.forEach((n, i) => { BI[n] = i; });
const PARENT = { chest: 'root', neck: 'chest', neck2: 'neck', head: 'neck2', tr1: 'head', tr2: 'tr1', tail: 'root', tail2: 'tail', earL: 'head', earR: 'head',
  fUL: 'chest', fLL: 'fUL', fFL: 'fLL', fUR: 'chest', fLR: 'fUR', fFR: 'fLR', hUL: 'root', hML: 'hUL', hLL: 'hML', hUR: 'root', hMR: 'hUR', hLR: 'hMR' };
const BODY = ['root', 'chest', 'neck', 'neck2', 'head', 'tr1', 'tr2'];
const n3 = MK.noise(11);

// ---------- the skin ----------
const B = (z, top, bot, w, k, n) => [0, (top + bot) / 2, z, 0, (top - bot) / 2, (top - bot) / 2, w, k, n || 2.25];
const N = (z, y, a, up, dn, w, k, n) => [0, y, z, a * RAD, up, dn, w, k, n || 2.15];
function tangent(a, b, c) { const d0 = b - a, d1 = c - b, m = (d0 + d1) / 2; return d0 * d1 <= 0 ? 0 : m > 0 ? Math.min(m, 3 * Math.min(d0, d1)) : Math.max(m, 3 * Math.max(d0, d1)); }
function ringAt(R, t) {
  const n = R.length - 1, i = clamp(Math.floor(t), 0, n - 1), u = clamp(t - i, 0, 1), p1 = R[i], p2 = R[i + 1], p0 = R[i - 1], p3 = R[i + 2], out = [];
  const u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = -2 * u3 + 3 * u2, h3 = u3 - 2 * u2 + u, h4 = u3 - u2;
  for (let k = 0; k < 9; k++) { const m1 = p0 ? tangent(p0[k], p1[k], p2[k]) : p2[k] - p1[k], m2 = p3 ? tangent(p1[k], p2[k], p3[k]) : p2[k] - p1[k]; out.push(h1 * p1[k] + h2 * p2[k] + h3 * m1 + h4 * m2); }
  return out;
}
const spow = (v, e) => (v < 0 ? -Math.pow(-v, e) : Math.pow(v, e));
// col(info) -> colour, info: { x, y, z, nx, ny, nz, v: -1 underneath .. 1 on top, k, t: 0..1 along, s: metres along }
function skin(R, chain, o) {
  const seg = o.seg, sub = o.sub, n = (R.length - 1) * sub, pos = [], idx = [], info = [], rows = [];
  let along = 0, last = null;
  for (let i = 0; i <= n; i++) {
    const r = ringAt(R, i / sub), c = Math.cos(r[3]), s = Math.sin(r[3]); rows.push(r);
    if (last) along += Math.hypot(r[1] - last[1], r[2] - last[2]); last = r;
    for (let j = 0; j < seg; j++) {
      const a = j / seg * TAU, e = 2 / r[8], sa = Math.sin(a), u = r[6] * spow(Math.cos(a), e), v = (sa >= 0 ? r[4] : r[5]) * spow(sa, e), b = o.bump ? 1 + o.bump(r, a, i / n) : 1;
      pos.push(r[0] + u * b, r[1] + v * c * b, r[2] - v * s * b); info.push([sa, r[7], i / n, along, a]);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, b + seg, a, b + seg, a + seg); }
  for (const [row, f] of [[0, 1], [n, 0]]) {
    const r = rows[row], m = pos.length / 3; pos.push(r[0], r[1], r[2]); info.push([0, r[7], row / n, row ? along : 0, 0]);
    for (let j = 0; j < seg; j++) { const a = row * seg + j, b = row * seg + (j + 1) % seg; if (f) idx.push(m, b, a); else idx.push(m, a, b); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  return finish(g, info, chain, o);
}
function finish(g, info, chain, o) {
  if (!g.index) { const ix = []; for (let i = 0; i < g.attributes.position.count; i++) ix.push(i); g.setIndex(ix); }
  const P = g.attributes.position.array, Nn = g.attributes.normal.array, n = P.length / 3, C = new Float32Array(n * 3), S = new Float32Array(n * 3), L = new Float32Array(n), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), q = {};
  for (let i = 0; i < n; i++) {
    const f = info ? info[i] : [0, 0, 0, 0, 0], k = i * 3;
    q.x = P[k]; q.y = P[k + 1]; q.z = P[k + 2]; q.nx = Nn[k]; q.ny = Nn[k + 1]; q.nz = Nn[k + 2]; q.v = f[0]; q.k = f[1]; q.t = f[2]; q.s = f[3]; q.a = f[4];
    const c = MK.rgb(typeof o.col === 'function' ? o.col(q) : o.col); let ao = 1 - 0.3 * Math.max(0, -q.ny);
    if (o.leg) ao *= 1 - 0.35 * smooth(0.2, 0.9, -q.nx * Math.sign(q.x || 1)) - 0.12 * smooth(0.5, 1, q.y / o.leg);
    C[k] = c[0] * ao; C[k + 1] = c[1] * ao; C[k + 2] = c[2] * ao;
    S[k] = o.rough == null ? 0.88 : o.rough; S[k + 1] = o.fur == null ? 1 : typeof o.fur === 'function' ? o.fur(q) : o.fur; S[k + 2] = o.pat == null ? 0 : typeof o.pat === 'function' ? o.pat(q) : o.pat; L[i] = q.s + (o.s0 || 0);
    const kk = clamp(q.k, 0, chain.length - 1), a = Math.min(Math.floor(kk), chain.length - 1), b = Math.min(a + 1, chain.length - 1), w = kk - a;
    si[i * 4] = BI[chain[a]]; si[i * 4 + 1] = BI[chain[b]]; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w;
  }
  const A = (nm, a, z) => g.setAttribute(nm, new T.BufferAttribute(a, z)); A('color', C, 3); A('surf', S, 3); A('along', L, 1); A('skinIndex', si, 4); A('skinWeight', sw, 4);
  return g;
}
// anything rigid on one bone: horns, eyes, noses, hooves
function part(g, bone, col, o) { if (g.attributes.uv) g.deleteAttribute('uv'); return finish(g, null, [bone], Object.assign({ col, fur: 0, rough: 0.6 }, o)); }
function pack(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const out = new T.BufferGeometry(), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), F = { position: 3, normal: 3, color: 3, surf: 3, along: 1, skinIndex: 4, skinWeight: 4 };
  for (const k in F) { const a = k === 'skinIndex' ? new Uint16Array(nv * 4) : new Float32Array(nv * F[k]); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, F[k])); }
  let v = 0, q = 0; for (const g of list) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx[q++] = ix[i] + v; v += g.attributes.position.count; g.dispose(); }
  out.setIndex(new T.BufferAttribute(idx, 1)); return out;
}

// ---------- legs ----------
// Drawn for a red deer and stretched: top is where the leg meets the body, r how thick, foot what it stands on.
function foreleg(o) {
  const k = o.top / 1.08, r = o.r || 1, z = o.z, x = o.x, f = o.foot || 'hoof', s = o.sh || r, h = o.hoof || r;
  const L = [[1.1, -.02, .05 * s, .06 * s, .03 * s, .35, 0.95], [1.03, -.01, .1 * s, .115 * s, .062 * s, .5, 1.12], [.9, .0, .118 * s, .135 * s, .078 * s, .85, 1.12], [.76, -.01, .08 * r, .1 * r, .066 * r, 1, 1.02], [.62, 0, .05 * r, .052 * r, .045 * r, 1, .95],
    [.5, .005, .042 * r, .036 * r, .038 * r, 1.5, .92], [.4, 0, .028 * r, .03 * r, .028 * r, 2, .92], [.22, -.005, .024 * r, .028 * r, .024 * r, 2, .92], [.13, 0, .029 * r, .032 * r, .028 * r, 2.5, .92]];
  if (f === 'hoof') L.push([.07, .02, .027 * r, .03 * r, .027 * r, 3, .92], [.05, .028, .037 * h, .036 * h, .033 * h, 3, .92], [0, .04, .05 * h, .045 * h, .04 * h, 3, .92]);
  else if (f === 'paw') L.push([.085, .01, .05 * h, .035 * h, .036 * h, 3, .92], [.045, .03, .085 * h, .04 * h, .048 * h, 3, .92], [.012, .035, .09 * h, .04 * h, .05 * h, 3, .92], [0, .035, .075 * h, .03 * h, .042 * h, 3, .92]);
  else L.push([.06, 0, .034 * h, .036 * h, .034 * h, 3, .92], [0, .004, .04 * h, .04 * h, .038 * h, 3, .92]);
  return { rings: L.map((q) => [q[0] * k, z + q[1] * k, q[2], q[3], q[4], q[5], x * q[6]]), J: [[x, .98 * k, z - .01], [x, .5 * k, z + .005 * k], [x, .13 * k, z]] };
}
function hindleg(o) {
  const k = o.top / 1.12, r = o.r || 1, z = o.z, x = o.x, f = o.foot || 'hoof', s = o.th || r, h = o.hoof || r, e = (o.bend == null ? 1 : o.bend) * k;
  const L = [[1.17, 0, .06 * s, .08 * s, .03 * s, .3, .9], [1.08, .01, .15 * s, .14 * s, .078 * s, .45, 1.14], [.95, .01, .18 * s, .165 * s, .1 * s, .7, 1.2], [.8, .03, .155 * s, .135 * s, .09 * s, 1, 1.14], [.68, 0, .094 * r, .092 * r, .056 * r, 1.6, 1], [.585, -.08, .052 * r, .06 * r, .04 * r, 2, .95],
    [.5, -.15, .036 * r, .048 * r, .033 * r, 2.5, .92], [.4, -.145, .031 * r, .033 * r, .028 * r, 3, .92], [.2, -.12, .026 * r, .028 * r, .025 * r, 3, .92], [.12, -.105, .031 * r, .032 * r, .029 * r, 3, .92]];
  if (f === 'hoof') L.push([.065, -.088, .028 * r, .03 * r, .027 * r, 3, .92], [.045, -.08, .037 * h, .036 * h, .034 * h, 3, .92], [0, -.066, .05 * h, .045 * h, .04 * h, 3, .92]);
  else if (f === 'paw') L.push([.08, -.09, .05 * h, .036 * h, .036 * h, 3, .92], [.04, -.07, .085 * h, .04 * h, .048 * h, 3, .92], [.012, -.065, .09 * h, .04 * h, .05 * h, 3, .92], [0, -.065, .075 * h, .03 * h, .042 * h, 3, .92]);
  else L.push([.06, -.1, .034 * h, .036 * h, .034 * h, 3, .92], [0, -.095, .04 * h, .04 * h, .038 * h, 3, .92]);
  return { rings: L.map((q) => [q[0] * k, z + q[1] * e, q[2], q[3], q[4], q[5], x * q[6]]), J: [[x, 1.02 * k, z], [x, .73 * k, z + .12 * e], [x, .5 * k, z - .16 * e]] };
}
const legRing = (q) => [q[6], q[0], q[1], -PI / 2, q[2], q[3], q[4], q[5], 2.2];

// a mane or a ridge of bristles standing on the back, between two places along the body (counted in rings)
function crest(R, t0, t1, h, w, col, chain, o) {
  const n = 22, pos = [], idx = [], info = []; let s = 0, last = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = ringAt(R, lerp(t0, t1, t)), up = [Math.cos(r[3]), -Math.sin(r[3])], e = h * Math.pow(Math.sin(PI * clamp(t * .94 + .03, 0, 1)), .5) * (.86 + .28 * Math.abs(Math.sin(i * 2.3))), bz = r[2] + up[1] * r[4] * .93, by = r[1] + up[0] * r[4] * .93;
    if (last) s += Math.hypot(by - last[0], bz - last[1]); last = [by, bz];
    for (const [x, k] of [[w, 0], [w * .7, .6], [0, 1], [-w * .7, .6], [-w, 0]]) { pos.push(x, by + up[0] * e * k, bz + up[1] * e * k - k * e * .25); info.push([1, r[7], t, s, 0]); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  return finish(g, info, chain, Object.assign({ col, rough: .95, fur: 1 }, o));
}

// ---------- horns, antlers, ears ----------
const V = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function both(list, put) { for (const s of [1, -1]) for (const [pts, r, seg] of list) put(MK.tube(pts.map((p) => [p[0] * s, p[1], p[2]]), r, seg || 6)); }
function antlers(at, h, pts, put) { // at: where they grow, h: how tall, pts: 1 spike .. 7 royal
  const [y, z, w] = at, P = (a, b, c) => [w + a * h, y + b * h, z + c * h], main = [P(0, 0, 0), P(.13, .2, -.1), P(.3, .46, -.17), P(.38, .72, -.1), P(.34, 1, .04)], L = [[main, [.024 * h + .008, .021 * h + .004, .017 * h, .013 * h, .004 * h], 7]];
  if (pts > 1) L.push([[P(.03, .06, -.02), P(.09, .12, .14), P(.1, .27, .24)], [.015 * h + .003, .012 * h, .003 * h]]);
  if (pts > 2) L.push([[P(.29, .44, -.17), P(.36, .5, -.02), P(.36, .64, .08)], [.014 * h, .011 * h, .003 * h]]);
  if (pts > 3) L.push([[P(.37, .7, -.1), P(.47, .85, -.16), P(.49, 1.0, -.16)], [.013 * h, .01 * h, .003 * h]]);
  if (pts > 4) L.push([[P(.11, .17, -.08), P(.17, .22, .07), P(.18, .34, .15)], [.012 * h, .009 * h, .003 * h]]);
  if (pts > 5) L.push([[P(.36, .84, -.03), P(.27, .97, -.08), P(.24, 1.08, -.1)], [.012 * h, .009 * h, .003 * h]]);
  if (pts > 6) L.push([[P(.37, .8, -.06), P(.42, .95, .04), P(.42, 1.1, .1)], [.011 * h, .008 * h, .003 * h]]);
  both(L, put);
}
function palm(at, put) { // moose
  const [y, z, w] = at;
  both([[[[w, y, z], [w + .16, y + .02, z - .02], [w + .3, y + .08, z - .02]], [.036, .032, .034], 8], [[[w + .22, y + .05, z], [w + .32, y + .1, z + .18], [w + .34, y + .24, z + .3]], [.03, .024, .005]], [[[w + .28, y + .06, z + .02], [w + .44, y + .1, z + .2], [w + .52, y + .24, z + .26]], [.028, .02, .005]]], put);
  const o = [[0, -.06], [.16, -.1], [.32, -.02], [.46, .1], [.6, .17], [.52, .24], [.66, .34], [.53, .37], [.6, .5], [.44, .46], [.42, .58], [.32, .46], [.18, .38], [.04, .16]];
  for (const s of [1, -1]) { let g = MK.slab(s > 0 ? o : o.map((p) => [-p[0], p[1]]), .03, .012); g = MK.at(g, s * (w + .26), y + .08, z - .02, -0.75, s * .25, s * .1); put(g); }
}
function ear(bone, x, y, z, len, w, tilt, out, inner, outer, o) { // a cupped leaf standing up from the head
  const s = Math.sign(x), g = MK.blob(8, 8, (d) => { const u = (d[1] + 1) / 2, k = Math.pow(Math.sin(PI * Math.pow(u, (o && o.fat) || .8) * .96 + .04), .75); return [d[0] * w * k, u * len, (d[2] * .22 - .5 * (d[2] > 0 ? (1 - d[0] * d[0]) : (1 - d[0] * d[0]) * .55)) * w * k]; });
  g.computeVertexNormals();
  finish(g, null, [bone], { col: (q) => (q.nz > .25 && Math.abs(q.x) < w * .6 ? mix(inner, '#1a120d', .42) : outer), fur: .5 });
  return MK.at(g, x, y, z, tilt, 0, -s * out);
}

// ---------- the species ----------
const K = {};
const warp = (q, f, a) => a * n3(q.x * f + 3, q.y * f, q.z * f);
// a coat: top, side, belly, with how far down the side runs; mottled a little so it never looks painted flat
const coat = (top, side, belly, lo, hi) => (q) => { const v = q.ny * .75 + warp(q, 5, .22), c = mix(mix(belly, side, smooth(lo == null ? -.75 : lo, (lo == null ? -.75 : lo) + .4, v)), top, smooth(hi == null ? .25 : hi, .95, v)); return mix(c, '#000000', .1 + warp(q, 14, .1)); };
const deerBody = (m) => [B(-.74, 1.06, .9, .06, 0), B(-.69, 1.15, .78, .14, 0), B(-.52, 1.22, .68, .2, 0), B(-.28, 1.2, .66, .205, .2), B(0, 1.17, .61, .22, .6), B(.25, 1.21, .56, .215, 1), B(.45, 1.26, .57, .185, 1),
  N(.62, 1.0, 22, .22, .26 * m, .15, 1.3), N(.76, 1.15, 48, .155 * m, .18 * m, .105 * m, 2), N(.89, 1.33, 55, .12 * m, .135 * m, .085 * m, 2.5), N(.99, 1.5, 50, .095 * m, .1 * m, .07, 3.2),
  N(1.07, 1.61, 15, .083, .09, .067, 4), N(1.15, 1.62, -18, .077, .09, .072, 4), N(1.24, 1.585, -24, .06, .073, .056, 4), N(1.34, 1.54, -24, .044, .05, .04, 4), N(1.42, 1.505, -24, .038, .038, .036, 4), N(1.455, 1.49, -24, .02, .02, .021, 4)];
const deerLegs = { f: { top: 1.08, z: .42, x: .12 }, h: { top: 1.12, z: -.5, x: .115 } };
const deerJ = { root: [0, 1.0, -.5], chest: [0, 1.0, -.05], neck: [0, 1.02, .58], neck2: [0, 1.36, .9], head: [0, 1.6, 1.05], tail: [0, 1.08, -.72] };
function deer(o) {
  return { name: o.name, size: o.size, body: deerBody(o.neck), legs: deerLegs, J: deerJ, eye: [.062, 1.625, 1.165, .0165], nose: [1.5, 1.45, .022], pale: o.pale,
    legCol: (q) => mix(mix(o.leg, o.side, smooth(.35, .8, q.y)), o.belly, .35 * smooth(.2, .8, -q.nx * Math.sign(q.x))), hoof: '#231c18',
    col: (q) => {
      if (q.k > 3.4) { const f = smooth(1.12, 1.4, q.z), c = mix(mix(o.side, o.top, .3 + .4 * q.ny), o.muz, f * .75); return mix(c, o.belly, .7 * smooth(-.2, -.75, q.ny) * (1 - f * .5) + .35 * MK.bump(q.z - 1.41, .025)); }
      const base = coat(o.top, o.side, o.belly, -.95, .3)(q); if (q.k > 1.15) return mix(base, o.mane, smooth(1.1, 1.8, q.k) * (o.neck > 1 ? .85 : .25));
      return mix(base, o.rump, smooth(-.6, -.71, q.z) * smooth(1.2, 1.02, q.y + warp(q, 9, .05)));
    },
    more: (put, c) => {
      put(ear('earL', .06, 1.66, 1.045, .185, .058, -.35, 1.05, '#cbb39a', o.side)); put(ear('earR', -.06, 1.66, 1.045, .185, .058, -.35, 1.05, '#cbb39a', o.side));
      if (o.pts) antlers([1.675, 1.075, .035], o.ant, o.pts, (g) => c.horn(g, (q) => mix(o.horn || '#6f5236', '#c9b084', smooth(1.9, 1.7 + o.ant * 1.0, q.y) * .75)));
      put(skin([B(-.7, 1.1, 1.03, .03, 0), B(-.76, 1.07, .97, .036, .8), B(-.79, .99, .9, .03, 1), B(-.79, .92, .88, .01, 1)], ['root', 'tail'], c.o({ col: (q) => (q.nz < -.1 ? o.side : o.rump) })));
    } };
}
const RED = { top: '#5f3a20', side: '#8a5a34', belly: '#b9966c', rump: '#d8b98c', leg: '#5a3d28', muz: '#33251c', mane: '#4a2f1e' };
K.stag = deer(Object.assign({ name: 'Stag', size: 1, neck: 1.18, pts: 6, ant: .74 }, RED));
K.royal = deer(Object.assign({ name: 'Royal stag', size: 1.08, neck: 1.28, pts: 7, ant: 1.02 }, RED, { mane: '#3a2417', top: '#4f2f1a' }));
K.brocket = deer(Object.assign({ name: 'Young stag', size: .9, neck: 1, pts: 1, ant: .36 }, RED, { side: '#96643b' }));
K.hind = deer(Object.assign({ name: 'Hind', size: .88, neck: .86, pts: 0 }, RED, { side: '#976640', top: '#6d4526' }));
K.pale = deer({ name: 'Pale stag', size: 1.06, neck: 1.25, pts: 7, ant: .95, top: '#cfc4b0', side: '#e6dccb', belly: '#f3ede0', rump: '#f7f2e8', leg: '#c9bca6', muz: '#8b7564', mane: '#d8cdb9', horn: '#8a6d4c' });
K.caribou = deer({ name: 'Caribou', size: .95, neck: 1.2, pts: 7, ant: 1.05, top: '#5a4a3e', side: '#7d6b5b', belly: '#d9d0c3', rump: '#ece6da', leg: '#4a3d34', muz: '#3b312a', mane: '#e4dccd', horn: '#6a4f38' });
K.doe = deer({ name: 'Caribou cow', size: .84, neck: .95, pts: 2, ant: .45, top: '#6a5a4c', side: '#8d7b6a', belly: '#d9d0c3', rump: '#ece6da', leg: '#54463b', muz: '#3b312a', mane: '#d8cfbf', horn: '#6a4f38' });

K.moose = { name: 'Moose', size: 1,
  body: [B(-1.0, 1.45, 1.24, .08, 0), B(-.93, 1.6, 1.05, .2, 0), B(-.7, 1.69, .95, .28, 0), B(-.35, 1.69, .92, .3, .2), B(0, 1.77, .86, .32, .6), B(.35, 1.98, .82, .31, 1), B(.6, 1.98, .86, .25, 1), N(.85, 1.56, 15, .29, .33, .19, 1.3), N(1.02, 1.66, 32, .2, .25, .14, 2), N(1.2, 1.78, 36, .16, .19, .115, 2.6), N(1.36, 1.88, 25, .13, .15, .1, 3.3), N(1.48, 1.91, -5, .11, .13, .1, 4), N(1.6, 1.88, -28, .1, .12, .095, 4), N(1.78, 1.77, -32, .083, .1, .072, 4), N(1.96, 1.65, -34, .085, .095, .08, 4), N(2.07, 1.575, -38, .085, .08, .082, 4), N(2.13, 1.53, -38, .045, .045, .045, 4)],
  legs: { f: { top: 1.62, z: .5, x: .17, r: 1.5, sh: 1.9 }, h: { top: 1.6, z: -.7, x: .16, r: 1.5, th: 1.75 } }, J: { root: [0, 1.4, -.7], chest: [0, 1.4, -.05], neck: [0, 1.5, .8], neck2: [0, 1.78, 1.18], head: [0, 1.88, 1.42], tail: [0, 1.5, -.98] },
  eye: [.088, 1.9, 1.6, .019], nose: [1.55, 2.11, .05], hoof: '#1d1815', legCol: (q) => mix('#a08a72', '#2b2019', smooth(.55, 1.05, q.y)), col: (q) => mix(coat('#2f221a', '#3b2a1f', '#241a14', -.9, .2)(q), '#6d5744', q.k > 3.4 ? .45 * smooth(1.55, 2, q.z) : .3 * smooth(.6, 1, q.ny) * (q.z > .1 && q.z < .75 ? 1 : 0)),
  more: (put, c) => { put(ear('earL', .08, 1.97, 1.42, .23, .07, -.3, .8, '#8d7862', '#3b2a1f')); put(ear('earR', -.08, 1.97, 1.42, .23, .07, -.3, .8, '#8d7862', '#3b2a1f')); palm([1.985, 1.5, .06], (g) => c.horn(g, (q) => mix('#8a6a45', '#d9c39a', smooth(.25, .7, Math.abs(q.x))))); put(part(MK.at(MK.ball(.045, .17, .065, 8), 0, 1.67, 1.44), 'head', '#2b2019', { fur: 1, rough: .9 })); put(part(MK.at(MK.ball(.04, .07, .04, 7), 0, 1.42, -1.0), 'tail', '#2b2019', { fur: 1 })); } };

K.gazelle = { name: 'Springer antelope', size: 1.05,
  body: [B(-.46, .68, .6, .035, 0), B(-.43, .735, .5, .09, 0), B(-.3, .775, .44, .13, 0), B(-.1, .765, .43, .135, .3), B(.1, .765, .4, .14, .8), B(.24, .79, .38, .125, 1), N(.35, .675, 30, .12, .14, .09, 1.3), N(.43, .79, 62, .078, .085, .058, 2), N(.49, .93, 64, .06, .065, .047, 2.6), N(.54, 1.04, 50, .052, .055, .042, 3.3), N(.59, 1.1, 8, .05, .052, .044, 4), N(.64, 1.1, -25, .046, .052, .045, 4), N(.7, 1.07, -30, .034, .042, .034, 4), N(.77, 1.025, -30, .024, .027, .023, 4), N(.805, 1.003, -30, .012, .012, .013, 4)],
  legs: { f: { top: .7, z: .22, x: .075, r: .56, sh: .72 }, h: { top: .72, z: -.32, x: .072, r: .56, th: .74 } }, J: { root: [0, .66, -.32], chest: [0, .64, -.02], neck: [0, .68, .34], neck2: [0, .92, .485], head: [0, 1.09, .57], tail: [0, .7, -.45] },
  eye: [.04, 1.11, .65, .0125], nose: [1.012, .8, .014], hoof: '#1d1815', legCol: (q) => mix('#d9b588', '#c48a4e', smooth(.3, .6, q.y)),
  col: (q) => { if (q.k > 3.4) return mix(mix('#f2e8d8', '#c48a4e', smooth(-.1, .5, q.ny)), '#5a3a22', .7 * MK.bump(Math.abs(q.x) - .034, .012) * smooth(.62, .7, q.z)); if (q.k > 1.25) return mix('#f3eadb', '#bd8248', smooth(-.75, -.1, q.v)); const d = q.v + warp(q, 6, .08); if (q.z < -.4) return '#f6efe3'; return d < -.42 ? '#f6efe3' : d < -.12 ? '#4a2c18' : mix('#c98f52', '#a86f39', smooth(.3, 1, d)); },
  more: (put, c) => { put(ear('earL', .036, 1.13, .565, .125, .033, -.3, .7, '#e9dccb', '#b9803f')); put(ear('earR', -.036, 1.13, .565, .125, .033, -.3, .7, '#e9dccb', '#b9803f')); both([[[[.022, 1.14, .6], [.04, 1.24, .56], [.075, 1.36, .53], [.08, 1.46, .55], [.06, 1.53, .58]], [.014, .013, .011, .008, .002], 7]], (g) => c.horn(g, (q) => mix('#1c1512', '#3c2c22', .5 + .5 * Math.sin(q.y * 190)))); put(part(MK.at(MK.ball(.014, .06, .016, 6), 0, .64, -.475), 'tail', '#2b1c12', { fur: 1 })); } };

K.gnu = { name: 'Wildebeest', size: 1,
  body: [B(-.78, 1.0, .88, .05, 0), B(-.73, 1.08, .76, .14, 0), B(-.5, 1.16, .66, .2, 0), B(-.2, 1.2, .62, .21, .3), B(.1, 1.28, .56, .22, .8), B(.38, 1.36, .54, .2, 1), N(.6, 1.1, 5, .24, .3, .15, 1.3), N(.78, 1.15, 12, .18, .24, .11, 2), N(.94, 1.18, 10, .14, .19, .09, 2.7), N(1.08, 1.19, -10, .11, .13, .085, 3.5), N(1.18, 1.15, -42, .1, .11, .085, 4), N(1.27, 1.04, -55, .083, .085, .068, 4), N(1.36, .91, -58, .068, .07, .058, 4), N(1.415, .82, -58, .068, .06, .062, 4), N(1.445, .775, -58, .03, .03, .035, 4)],
  legs: { f: { top: 1.05, z: .36, x: .115, r: .85, sh: 1.05 }, h: { top: .98, z: -.52, x: .11, r: .85, th: .95 } }, J: { root: [0, .95, -.52], chest: [0, 1.0, -.05], neck: [0, 1.1, .55], neck2: [0, 1.17, .88], head: [0, 1.18, 1.1], tail: [0, 1.02, -.76] },
  eye: [.078, 1.14, 1.2, .016], nose: [.79, 1.43, .034], hoof: '#17130f', legCol: (q) => mix('#8a6d4d', '#4a4038', smooth(.4, .8, q.y)),
  col: (q) => { if (q.k > 3.3) return mix('#4a4039', '#16120f', smooth(1.12, 1.26, q.z)); const c = coat('#453c35', '#6a5d51', '#3d342d', -.85, .2)(q); return q.z > .12 && q.k < 2.9 ? mix(c, '#241d18', .55 * smooth(.3, .8, Math.sin(q.s * 46 + warp(q, 4, 2.4))) * smooth(.12, .3, q.z)) : c; },
  more: (put, c) => { put(ear('earL', .075, 1.22, 1.08, .15, .036, -.1, 1.5, '#6a5d51', '#3d342d')); put(ear('earR', -.075, 1.22, 1.08, .15, .036, -.1, 1.5, '#6a5d51', '#3d342d')); both([[[[.03, 1.27, 1.13], [.14, 1.25, 1.14], [.25, 1.24, 1.13], [.29, 1.35, 1.12], [.22, 1.45, 1.12]], [.042, .034, .026, .018, .003], 8]], (g) => c.horn(g, '#2a231d'));
    put(c.crest(5, 9.6, .1, .03, '#17120f')); put(part(MK.at(MK.ball(.04, .17, .13, 8), 0, .97, .96, .3), 'neck2', '#1c1612', { fur: 1, rough: .9 })); put(tuft(.62, -.78, 1.02, '#17120f', c)); } };
function tuft(len, z, y, col, c, w) { w = w || 1; return skin([B(z + .02, y + .02, y - .02, .02 * w, 0), B(z - .05, y - .04, y - .09, .02 * w, .8), B(z - .08, y - len * .4, y - len * .4 - .03, .015 * w, 1.3), B(z - .09, y - len * .62, y - len * .64, .022 * w, 2), B(z - .09, y - len * .84, y - len * .9, .036 * w, 2), B(z - .08, y - len, y - len - .01, .008, 2)].map((r, i) => (i ? [0, r[1], r[2], -PI / 2, .02 * w * (i > 2 ? 1.5 : 1), .02 * w * (i > 2 ? 1.5 : 1), r[6], r[7], 2] : r)), ['root', 'tail', 'tail2'], c.o({ col, fur: .7 })); }

K.buffalo = { name: 'Buffalo', size: 1,
  body: [B(-1.0, 1.2, 1.02, .07, 0), B(-.94, 1.32, .85, .22, 0), B(-.7, 1.42, .72, .33, 0), B(-.3, 1.42, .62, .38, .3), B(.1, 1.47, .58, .39, .7), B(.45, 1.56, .6, .34, 1), N(.72, 1.2, -2, .3, .36, .24, 1.3), N(.92, 1.2, 0, .24, .28, .19, 2), N(1.08, 1.21, -5, .19, .22, .16, 2.8), N(1.22, 1.2, -25, .16, .17, .15, 3.8), N(1.34, 1.13, -45, .14, .15, .14, 4), N(1.46, 1.01, -50, .118, .12, .112, 4), N(1.57, .88, -52, .108, .1, .108, 4), N(1.625, .815, -52, .06, .055, .065, 4)],
  legs: { f: { top: 1.12, z: .45, x: .2, r: 1.35, sh: 1.6 }, h: { top: 1.12, z: -.68, x: .19, r: 1.35, th: 1.55 } }, J: { root: [0, 1.1, -.68], chest: [0, 1.1, -.05], neck: [0, 1.2, .66], neck2: [0, 1.2, 1.0], head: [0, 1.22, 1.2], tail: [0, 1.22, -.98] },
  eye: [.128, 1.12, 1.35, .019], nose: [.845, 1.625, .055], hoof: '#14110f', legCol: (q) => mix('#2e2723', '#201b18', smooth(.3, 1, q.y)), fur: .45, col: (q) => mix(coat('#2c2622', '#26211d', '#1b1714', -.8, .3)(q), '#463b33', q.k > 3.5 ? .3 : .18 * (1 + n3(q.x * 3, q.y * 3, q.z * 3))),
  more: (put, c) => { put(ear('earL', .14, 1.14, 1.24, .24, .075, .1, 1.85, '#3a302a', '#231e1a')); put(ear('earR', -.14, 1.14, 1.24, .24, .075, .1, 1.85, '#3a302a', '#231e1a')); both([[[[.0, 1.36, 1.3], [.13, 1.37, 1.29], [.28, 1.27, 1.24], [.45, 1.25, 1.2], [.53, 1.4, 1.18], [.46, 1.55, 1.17]], [.085, .088, .066, .05, .032, .005], 9]], (g) => c.horn(g, (q) => mix('#4a4038', '#1c1815', smooth(.15, .4, Math.abs(q.x))))); put(tuft(.75, -1.0, 1.2, '#1b1714', c, 1.3)); } };

const boarBody = (m) => [B(-.72, .72, .6, .05, 0), B(-.67, .78, .46, .13, 0), B(-.5, .84, .36, .2, 0), B(-.2, .87, .3, .225, .3), B(.1, .92, .28, .23, .8), B(.35, .93, .32, .2, 1), N(.55, .66, -5, .23 * m, .25, .16, 1.4), N(.7, .64, -10, .19 * m, .19, .135, 2.3), N(.84, .61, -16, .15, .15, .115, 3.4), N(.96, .565, -22, .122, .135, .1, 4), N(1.09, .5, -24, .09, .1, .074, 4), N(1.2, .445, -22, .068, .07, .056, 4), N(1.27, .418, -18, .062, .056, .055, 4), N(1.29, .411, -18, .052, .048, .048, 4)];
const boarJ = { root: [0, .66, -.45], chest: [0, .68, -.05], neck: [0, .66, .5], neck2: [0, .64, .7], head: [0, .62, .86], tail: [0, .7, -.7] };
K.boar = { name: 'Wild boar', size: 1.05, body: boarBody(1.05), legs: { f: { top: .62, z: .3, x: .12, r: .86, sh: 1.05 }, h: { top: .64, z: -.44, x: .115, r: .86, th: 1.05 } }, J: boarJ, bump: (r, a, t) => .035 * n3(Math.cos(a) * 3, Math.sin(a) * 3, t * 22),
  eye: [.082, .64, .965, .0125], nose: [.417, 1.29, .04], hoof: '#1a1614', legCol: (q) => mix('#1d1815', '#3b3029', smooth(.25, .6, q.y)), col: (q) => mix(coat('#2c2420', '#4b3e34', '#332a23', -.85, .1)(q), '#8a7763', (q.k > 3.6 ? .35 * smooth(1, 1.2, q.z) : .28 * smooth(.2, .8, n3(q.x * 16, q.y * 16, q.z * 5)))),
  more: (put, c) => { put(ear('earL', .075, .72, .84, .15, .055, -.15, .35, '#4a3c33', '#2c2420')); put(ear('earR', -.075, .72, .84, .15, .055, -.15, .35, '#4a3c33', '#2c2420')); both([[[[.045, .43, 1.17], [.075, .455, 1.19], [.082, .5, 1.17]], [.011, .009, .002]]], (g) => c.horn(g, '#e9dfc8')); put(c.crest(1.6, 8.6, .075, .045, '#1b1613')); put(tuft(.3, -.7, .7, '#1b1613', c, .8)); } };
K.warthog = { name: 'Warthog', size: .9, body: boarBody(.86), legs: { f: { top: .62, z: .3, x: .11, r: .78, sh: .95 }, h: { top: .64, z: -.44, x: .11, r: .78, th: .95 } }, J: boarJ, fur: .4,
  eye: [.08, .65, .95, .013], nose: [.417, 1.29, .042], hoof: '#1a1614', legCol: (q) => mix('#4a3c32', '#7a6655', smooth(.2, .6, q.y)), col: (q) => coat('#6b5746', '#86705c', '#6d5a4a', -.85, .2)(q),
  more: (put, c) => { put(ear('earL', .075, .71, .84, .12, .045, -.1, .8, '#8a7462', '#5b4a3d')); put(ear('earR', -.075, .71, .84, .12, .045, -.1, .8, '#8a7462', '#5b4a3d')); both([[[[.05, .43, 1.15], [.14, .43, 1.18], [.19, .53, 1.17], [.15, .63, 1.15]], [.019, .017, .012, .003], 7], [[[.05, .41, 1.14], [.1, .43, 1.16], [.115, .49, 1.15]], [.011, .009, .002]]], (g) => c.horn(g, '#efe6d2')); for (const s of [1, -1]) put(part(MK.at(MK.ball(.03, .035, .03, 7), s * .088, .55, .99), 'head', '#6d5a4a', { fur: .3, rough: .9 }));
    put(c.crest(2.4, 9, .12, .035, '#4a2f20')); put(tuft(.42, -.7, .7, '#3a2d25', c, .7)); } };

K.bear = { name: 'Brown bear', size: 1.08, body: [B(-.85, .78, .66, .06, 0), B(-.8, .9, .5, .2, 0), B(-.6, 1.0, .42, .3, 0), B(-.25, .98, .38, .32, .3), B(.1, 1.0, .36, .32, .7), B(.4, 1.1, .4, .28, 1), N(.62, .84, 2, .24, .27, .2, 1.4), N(.78, .86, 6, .19, .22, .17, 2.2), N(.92, .88, 2, .165, .175, .155, 3.2), N(1.03, .88, -8, .15, .155, .15, 4), N(1.13, .86, -18, .125, .13, .125, 4), N(1.22, .82, -20, .072, .09, .075, 4), N(1.33, .785, -18, .053, .065, .053, 4), N(1.395, .767, -18, .035, .035, .034, 4)],
  legs: { f: { top: .8, z: .36, x: .19, r: 1.75, sh: 1.75, hoof: 1.75, foot: 'paw' }, h: { top: .82, z: -.55, x: .18, r: 1.7, th: 1.7, hoof: 1.75, foot: 'paw', bend: .7 } }, J: { root: [0, .8, -.55], chest: [0, .8, -.05], neck: [0, .85, .58], neck2: [0, .87, .84], head: [0, .88, .98], tail: [0, .8, -.84] }, bump: (r, a, t) => .03 * n3(Math.cos(a) * 3, Math.sin(a) * 3, t * 18),
  eye: [.074, .895, 1.175, .0125], nose: [.79, 1.395, .026], hoof: '#241812', legCol: (q) => mix('#2f1f15', '#4b3221', smooth(.2, .7, q.y)), col: (q) => mix(coat('#6b4a30', '#543824', '#3a2618', -.8, .1)(q), '#a98660', q.k > 3.8 ? .55 * smooth(1.18, 1.3, q.z) : .25 * smooth(.5, 1, q.ny) * MK.bump(q.z - .4, .3)),
  more: (put) => { put(ear('earL', .105, .97, .98, .1, .062, -.1, .55, '#6d4d35', '#452e1e', { fat: .55 })); put(ear('earR', -.105, .97, .98, .1, .062, -.1, .55, '#6d4d35', '#452e1e', { fat: .55 })); put(part(MK.at(MK.ball(.06, .06, .05, 7), 0, .74, -.86), 'tail', '#452e1e', { fur: 1, rough: .9 })); } };

const dogEars = (c1, c2, o) => (put) => { for (const s of [1, -1]) put(ear(s > 0 ? 'earL' : 'earR', s * o[0], o[1], o[2], o[3], o[4], -.12, o[5] || .25, c1, c2)); };
const brush = (z, y, len, w, col, c, drop) => skin([[0, y, z + .04, PI, w * .5, w * .5, w * .5, 0, 2], [0, y - .02 * len, z - .06 * len, PI, w * .6, w * .6, w * .6, .8, 2], [0, y - (drop || .3) * len * .5, z - .32 * len, PI, w, w, w * .95, 1.4, 2], [0, y - (drop || .3) * len, z - .66 * len, PI, w * 1.05, w * 1.05, w, 2, 2], [0, y - (drop || .3) * len * 1.1, z - .9 * len, PI, w * .6, w * .6, w * .6, 2, 2], [0, y - (drop || .3) * len * 1.1, z - len, PI, w * .12, w * .12, w * .12, 2, 2]], ['root', 'tail', 'tail2'], c.o({ col }));
K.fox = { name: 'Fox', size: 1.12, body: [B(-.3, .36, .27, .03, 0), B(-.27, .385, .22, .055, 0), B(-.15, .395, .205, .068, 0), B(0, .385, .2, .068, .4), B(.13, .39, .175, .072, 1), N(.22, .32, 25, .078, .092, .062, 1.4), N(.28, .385, 45, .062, .072, .054, 2.3), N(.32, .44, 35, .053, .062, .051, 3.2), N(.36, .47, 0, .047, .05, .052, 4), N(.4, .47, -12, .041, .045, .048, 4), N(.44, .455, -14, .025, .03, .028, 4), N(.49, .44, -12, .0165, .02, .016, 4), N(.52, .433, -10, .008, .008, .008, 4)],
  legs: { f: { top: .33, z: .13, x: .045, r: .42, sh: .5, hoof: .4, foot: 'paw' }, h: { top: .34, z: -.17, x: .045, r: .42, th: .5, hoof: .4, foot: 'paw' } }, J: { root: [0, .33, -.17], chest: [0, .32, 0], neck: [0, .33, .2], neck2: [0, .41, .3], head: [0, .46, .35], tail: [0, .35, -.29] },
  eye: [.03, .474, .418, .0065], nose: [.436, .525, .0095], hoof: '#17110e', legCol: (q) => mix('#1c1512', '#b9531c', smooth(.12, .24, q.y)), col: (q) => { const w = q.k > 3.6 ? smooth(.0, -.45, q.ny) + .8 * smooth(.02, .045, Math.abs(q.x)) * smooth(.41, .46, q.z) * smooth(.4, -.2, q.ny) : smooth(-.35, -.75, q.v) * smooth(.05, .2, q.z) + .4 * smooth(-.6, -.95, q.v); return mix(mix('#c55f22', '#a3481a', smooth(.3, 1, q.ny)), '#f2e8da', clamp(w, 0, 1)); },
  more: (put, c) => { dogEars('#e9dccb', '#1f1713', [.031, .505, .355, .092, .032])(put); put(brush(-.29, .35, .42, .058, (q) => mix('#b9541e', '#f4ece0', smooth(.8, .86, q.t)), c, .35)); } };
const wolfBody = [B(-.55, .7, .56, .05, 0), B(-.5, .77, .46, .11, 0), B(-.32, .8, .42, .135, 0), B(-.05, .78, .4, .135, .4), B(.2, .8, .34, .15, 1), B(.34, .82, .36, .14, 1), N(.46, .67, 18, .165, .2, .128, 1.4), N(.58, .75, 34, .14, .155, .115, 2.3), N(.67, .82, 22, .118, .132, .104, 3.2), N(.75, .86, -5, .1, .1, .095, 4), N(.83, .855, -14, .078, .085, .081, 4), N(.9, .825, -15, .049, .055, .05, 4), N(1.0, .795, -12, .034, .04, .033, 4), N(1.062, .783, -10, .017, .017, .017, 4)];
const wolfJ = { root: [0, .67, -.34], chest: [0, .66, -.02], neck: [0, .68, .42], neck2: [0, .79, .62], head: [0, .85, .73], tail: [0, .68, -.53] };
const wolfLegs = { f: { top: .68, z: .27, x: .085, r: .85, sh: .92, hoof: .82, foot: 'paw' }, h: { top: .7, z: -.36, x: .085, r: .85, th: .92, hoof: .82, foot: 'paw' } };
const pelt = (dk, md, lt) => (q) => { if (q.k > 3.6) { const w = smooth(.1, -.35, q.ny) + .7 * smooth(.045, .07, Math.abs(q.x)) * smooth(.82, .92, q.z); return mix(mix(md, dk, smooth(.2, .9, q.ny) * .8), lt, clamp(w, 0, 1)); } return mix(coat(dk, md, lt, -.75, .05)(q), dk, .3 * smooth(.1, .7, n3(q.x * 9, q.y * 9, q.z * 4)) * smooth(-.2, .4, q.ny)); };
K.wolf = { name: 'Wolf', size: 1.05, body: wolfBody, legs: wolfLegs, J: wolfJ, bump: (r, a, t) => .03 * n3(Math.cos(a) * 3, Math.sin(a) * 3, t * 24), eye: [.05, .868, .872, .0095], eyeCol: '#c9922c', nose: [.79, 1.066, .017], hoof: '#2a2522', legCol: (q) => mix('#8d8377', '#6d645a', smooth(.2, .6, q.y)), col: pelt('#3d3a38', '#7f776d', '#cfc6b8'),
  more: (put, c) => { dogEars('#a3988a', '#3d3a38', [.057, .93, .735, .115, .042])(put); put(brush(-.53, .67, .52, .07, (q) => mix('#6b645c', '#2b2826', smooth(.7, .95, q.t)), c, .75)); } };
K.hyena = { name: 'Hyena', size: 1.0, body: wolfBody.map((r) => { const q = r.slice(), d = smooth(.35, -.5, r[2]); q[1] -= .1 * d; if (r[7] > 1.2 && r[7] < 3.6) { q[4] *= 1.08; q[5] *= 1.05; q[6] *= 1.1; } if (r[7] >= 4) { q[4] *= 1.12; q[5] *= 1.12; q[6] *= 1.14; } return q; }), legs: { f: { top: .7, z: .27, x: .09, r: .95, sh: 1.05, hoof: .85, foot: 'paw' }, h: { top: .6, z: -.36, x: .085, r: .9, th: .9, hoof: .82, foot: 'paw' } }, J: Object.assign({}, wolfJ, { root: [0, .58, -.34], tail: [0, .6, -.53] }),
  pat: 4, eye: [.055, .872, .872, .0105], nose: [.787, 1.07, .021], hoof: '#2a2420', legCol: (q) => mix('#4a3f35', '#9c8668', smooth(.1, .5, q.y)), patL: .8, col: (q) => (q.k > 3.7 ? mix('#8f7a5e', '#2d241e', smooth(.88, 1.02, q.z)) : coat('#8d7656', '#a78e6b', '#b59d7b', -.85, .3)(q)),
  more: (put, c) => { for (const s of [1, -1]) put(ear(s > 0 ? 'earL' : 'earR', s * .07, .93, .74, .1, .052, -.1, .45, '#5a4a3b', '#6e5b45', { fat: .55 })); put(c.crest(3.6, 8.6, .06, .03, '#5a4937')); put(brush(-.53, .58, .32, .035, '#2b221b', c, .8)); } };
K.leopard = { name: 'Snow leopard', size: 1.1, body: [B(-.55, .5, .4, .04, 0), B(-.5, .57, .32, .1, 0), B(-.3, .6, .29, .125, 0), B(0, .57, .28, .125, .4), B(.25, .6, .26, .13, 1), N(.4, .5, 15, .12, .14, .1, 1.4), N(.5, .55, 22, .097, .1, .087, 2.3), N(.58, .585, 10, .085, .09, .082, 3.3), N(.65, .595, -5, .082, .08, .085, 4), N(.71, .585, -12, .07, .07, .075, 4), N(.765, .565, -14, .044, .05, .049, 4), N(.81, .553, -14, .025, .027, .028, 4)],
  legs: { f: { top: .5, z: .2, x: .08, r: .82, sh: .82, hoof: .85, foot: 'paw' }, h: { top: .52, z: -.33, x: .08, r: .85, th: .9, hoof: .85, foot: 'paw' } }, J: { root: [0, .5, -.33], chest: [0, .48, 0], neck: [0, .5, .37], neck2: [0, .57, .52], head: [0, .59, .62], tail: [0, .48, -.53] },
  pat: 3, patL: 1, eye: [.043, .61, .752, .009], eyeCol: '#9db48a', nose: [.565, .812, .012], hoof: '#8c877f', legCol: () => '#c4beb3', col: (q) => mix(coat('#aaa49a', '#c9c3b7', '#f0ece4', -.55, .3)(q), '#f0ece4', q.k > 3.8 ? smooth(.1, -.4, q.ny) + smooth(.76, .8, q.z) * .5 : 0),
  more: (put, c) => { for (const s of [1, -1]) put(ear(s > 0 ? 'earL' : 'earR', s * .062, .645, .625, .055, .037, -.1, .55, '#d8d2c6', '#4a4640', { fat: .5 })); put(brush(-.53, .48, .82, .055, '#bdb7ab', Object.assign({}, c, { o: (a) => c.o(Object.assign({ pat: 1 }, a)) }), .45)); } };

const hareB = [B(-.2, .18, .1, .02, 0), B(-.18, .24, .06, .055, 0), B(-.1, .28, .05, .075, 0), B(0, .255, .06, .068, .5), B(.08, .225, .07, .055, 1), N(.14, .2, 30, .047, .052, .042, 2), N(.18, .24, 15, .04, .042, .037, 3.3), N(.215, .25, -10, .036, .036, .034, 4), N(.25, .24, -20, .025, .027, .024, 4), N(.272, .232, -20, .012, .012, .012, 4)].map((r) => { r[1] -= .035; return r; });
const hare = (nm, dk, md, lt, tip) => ({ name: nm, size: 1.25, body: hareB, legs: { f: { top: .13, z: .09, x: .03, r: .24, sh: .26, hoof: .22, foot: 'paw' }, h: { top: .15, z: -.09, x: .052, r: .3, th: .42, hoof: .42, foot: 'paw', bend: .7 } }, J: { root: [0, .12, -.1], chest: [0, .125, 0], neck: [0, .155, .11], neck2: [0, .185, .16], head: [0, .21, .195], tail: [0, .125, -.19] },
  eye: [.031, .221, .226, .0075], nose: [.199, .275, .0055], hoof: md, legCol: () => md, col: coat(dk, md, lt, -.7, .2), more: (put) => { for (const s of [1, -1]) put(ear(s > 0 ? 'earL' : 'earR', s * .015, .24, .19, .135, .021, -.4, .14, '#d8b9a4', (q) => (q.y > .108 ? tip : md))); put(part(MK.at(MK.ball(.026, .026, .022, 7), 0, .135, -.2), 'tail', '#f3eee5', { fur: 1, rough: .95 })); } });
K.hare = hare('Hare', '#6b5238', '#94754f', '#d8c7a9', '#1f1814'); K.snowhare = hare('Snow hare', '#dfe3e6', '#f1f3f4', '#ffffff', '#22201f');

const ramBody = [B(-.62, .82, .7, .05, 0), B(-.57, .92, .58, .15, 0), B(-.4, .97, .5, .2, 0), B(-.1, .96, .47, .21, .4), B(.15, .97, .44, .21, .9), B(.34, 1.0, .46, .18, 1), N(.5, .84, 20, .19, .22, .14, 1.4), N(.62, .95, 42, .14, .16, .11, 2.2), N(.72, 1.07, 40, .115, .12, .09, 3), N(.8, 1.15, 10, .095, .1, .08, 3.8), N(.88, 1.15, -25, .085, .09, .075, 4), N(.96, 1.1, -34, .064, .07, .055, 4), N(1.05, 1.04, -34, .047, .05, .044, 4), N(1.095, 1.01, -34, .024, .024, .026, 4)];
const goat = (o) => ({ name: o.name, size: o.size, body: ramBody, legs: { f: { top: .84, z: .3, x: .12, r: .88, sh: 1.0 }, h: { top: .86, z: -.4, x: .115, r: .88, th: 1.0 } }, J: { root: [0, .78, -.4], chest: [0, .78, -.05], neck: [0, .85, .47], neck2: [0, 1.0, .65], head: [0, 1.13, .78], tail: [0, .84, -.6] },
  eye: [.068, 1.165, .885, .013], nose: [1.018, 1.09, .017], hoof: '#1a1613', legCol: (q) => mix(o.leg, o.side, smooth(.35, .65, q.y)), col: (q) => { const c = coat(o.top, o.side, o.belly, -.8, .3)(q); if (q.k > 3.5) return mix(mix(o.side, o.top, .3), o.belly, .7 * smooth(1.0, 1.06, q.z)); return mix(c, o.belly, smooth(-.54, -.6, q.z) * .9); },
  more: (put, c) => { put(ear('earL', .07, 1.19, .79, .11, .034, -.1, 1.3, '#cbb9a2', o.side)); put(ear('earR', -.07, 1.19, .79, .11, .034, -.1, 1.3, '#cbb9a2', o.side)); both(o.horns, (g) => c.horn(g, (q) => mix(o.horn, '#2a211a', .28 + .28 * Math.sin((q.y - q.z) * 95)), .8)); if (o.beard) put(part(MK.at(MK.ball(.022, .085, .03, 7), 0, .97, .985), 'head', o.top, { fur: 1, rough: .95 })); put(part(MK.at(MK.ball(.03, .06, .03, 7), 0, .8, -.63), 'tail', o.top, { fur: 1, rough: .95 })); } });
const curl = []; for (let i = 0; i <= 11; i++) { const a = -1.9 + i / 11 * 5.3, r = .165 - i * .0045; curl.push([.045 + .015 * i + .03 * Math.sin(i / 11 * PI), 1.125 - Math.cos(a + .25) * r * -1 - .02, .77 - Math.sin(a + .25) * r * -1 * -1]); }
K.ram = goat({ name: 'Bighorn ram', size: 1.05, top: '#5b4634', side: '#846a50', belly: '#ece4d6', leg: '#4a3a2c', horn: '#a88b63', horns: [[curl, [.05, .049, .047, .044, .04, .036, .031, .026, .02, .014, .008, .003], 9]] });
K.ibex = goat({ name: 'Ibex', size: .98, top: '#4d4036', side: '#7d6c5b', belly: '#d9cebd', leg: '#2d2520', horn: '#6b5a48', beard: true, horns: [[[[.035, 1.22, .84], [.06, 1.42, .84], [.1, 1.62, .74], [.14, 1.73, .55], [.17, 1.7, .36], [.18, 1.6, .24]], [.034, .032, .028, .022, .014, .003], 9]] });

K.zebra = { name: 'Zebra', size: 1, pat: 1, patL: 1, body: [B(-.85, 1.1, .95, .06, 0), B(-.8, 1.24, .82, .17, 0), B(-.6, 1.33, .7, .25, 0), B(-.25, 1.28, .66, .26, .3), B(.1, 1.28, .62, .27, .7), B(.4, 1.35, .63, .23, 1), N(.6, 1.13, 25, .23, .27, .17, 1.4), N(.74, 1.3, 45, .18, .19, .12, 2), N(.88, 1.48, 48, .145, .15, .095, 2.6), N(.99, 1.6, 38, .12, .125, .085, 3.3), N(1.08, 1.67, 5, .105, .115, .085, 4), N(1.17, 1.65, -30, .093, .11, .082, 4), N(1.28, 1.56, -40, .073, .09, .063, 4), N(1.4, 1.45, -42, .058, .065, .053, 4), N(1.47, 1.385, -42, .05, .05, .05, 4), N(1.5, 1.355, -42, .022, .022, .025, 4)],
  legs: { f: { top: 1.1, z: .38, x: .14, r: 1.05, sh: 1.2 }, h: { top: 1.14, z: -.6, x: .135, r: 1.05, th: 1.25 } }, J: { root: [0, 1.05, -.6], chest: [0, 1.05, -.05], neck: [0, 1.12, .56], neck2: [0, 1.46, .86], head: [0, 1.65, 1.05], tail: [0, 1.14, -.83] },
  eye: [.077, 1.66, 1.19, .0175], nose: [1.375, 1.495, .03], hoof: '#17130f', legCol: () => '#ece6da', col: (q) => (q.k > 3.8 ? mix('#ece6da', '#1c1714', smooth(1.36, 1.43, q.z)) : mix('#efe9dd', '#d8cdb8', .5 * smooth(.2, 1, q.ny))), patF: (q) => (q.k > 3.8 ? 1 - smooth(1.3, 1.38, q.z) : smooth(-1, -.75, q.v)),
  more: (put, c) => { put(ear('earL', .06, 1.75, 1.04, .15, .045, -.1, .3, '#d8cdb8', '#2a241f')); put(ear('earR', -.06, 1.75, 1.04, .15, .045, -.1, .3, '#d8cdb8', '#2a241f')); put(c.crest(5.3, 10.6, .1, .024, (q) => (Math.sin(q.s * 58) > 0 ? '#1d1815' : '#e6dfd2'))); put(tuft(.75, -.84, 1.12, '#1c1714', c, 1.2)); } };
K.giraffe = { name: 'Giraffe', size: 1, pat: 2, patL: .85, body: [B(-.9, 2.2, 2.0, .08, 0), B(-.84, 2.4, 1.85, .2, 0), B(-.6, 2.55, 1.7, .29, 0), B(-.2, 2.65, 1.58, .32, .4), B(.2, 2.85, 1.5, .32, .9), B(.5, 3.0, 1.55, .26, 1), N(.72, 2.6, 40, .34, .36, .2, 1.4), N(.9, 3.0, 62, .24, .25, .16, 1.9), N(1.08, 3.5, 68, .19, .19, .13, 2.3), N(1.25, 4.05, 70, .155, .155, .11, 2.8), N(1.4, 4.55, 66, .135, .135, .1, 3.3), N(1.5, 4.8, 40, .13, .13, .1, 3.8), N(1.62, 4.88, -5, .12, .13, .1, 4), N(1.76, 4.84, -28, .1, .11, .09, 4), N(1.95, 4.72, -32, .068, .075, .063, 4), N(2.09, 4.625, -32, .054, .054, .054, 4), N(2.14, 4.595, -32, .025, .025, .03, 4)],
  legs: { f: { top: 2.55, z: .46, x: .19, r: 1.55, sh: 1.9 }, h: { top: 2.35, z: -.64, x: .18, r: 1.55, th: 1.6, bend: .62 } }, J: { root: [0, 2.15, -.64], chest: [0, 2.2, -.05], neck: [0, 2.6, .62], neck2: [0, 3.8, 1.15], head: [0, 4.78, 1.46], tail: [0, 2.25, -.88] },
  eye: [.095, 4.88, 1.76, .023], nose: [4.6, 2.14, .03], hoof: '#4a3c30', legCol: (q) => mix('#ead9b8', '#e2cda5', .5), patLF: (q) => smooth(.75, 1.5, q.y), col: (q) => (q.k > 3.8 ? mix('#d3b27f', '#8c6c4a', smooth(1.85, 2.1, q.z)) : '#ecdcba'), patF: (q) => (q.k > 3.8 ? .5 * (1 - smooth(1.65, 1.85, q.z)) : smooth(-1, -.8, q.v)),
  more: (put, c) => { put(ear('earL', .1, 4.92, 1.5, .2, .055, -.1, 1.1, '#ead9b8', '#c49c64')); put(ear('earR', -.1, 4.92, 1.5, .2, .055, -.1, 1.1, '#ead9b8', '#c49c64')); both([[[[.05, 4.98, 1.6], [.06, 5.08, 1.57], [.065, 5.17, 1.55]], [.028, .022, .032], 7]], (g) => c.horn(g, (q) => (q.y > 5.13 ? '#241a13' : '#b98d57'))); put(c.crest(5.6, 11.6, .11, .03, '#7a4a26')); put(tuft(1.3, -.9, 2.25, '#1f1712', c, 1.5)); } };
K.elephant = { name: 'Elephant', size: 1, fur: .12, body: [B(-1.5, 2.2, 1.8, .15, 0), B(-1.42, 2.5, 1.5, .45, 0), B(-1.1, 2.8, 1.25, .72, 0), B(-.5, 2.95, 1.1, .85, .3), B(0, 2.92, 1.08, .86, .6), B(.5, 2.92, 1.2, .78, 1), B(.9, 2.95, 1.35, .6, 1), N(1.2, 2.4, 5, .52, .62, .45, 1.5), N(1.45, 2.52, 8, .5, .52, .4, 2.5), N(1.7, 2.62, 0, .5, .5, .42, 3.7), N(1.95, 2.55, -20, .43, .42, .36, 4), N(2.12, 2.32, -55, .27, .3, .25, 4), N(2.2, 1.95, -78, .19, .2, .185, 4.5), N(2.23, 1.5, -88, .15, .15, .145, 5), N(2.21, 1.05, -92, .115, .115, .115, 5.5), N(2.21, .65, -85, .09, .09, .09, 6), N(2.27, .36, -62, .075, .075, .075, 6), N(2.32, .27, -55, .06, .06, .06, 6)],
  legs: { f: { top: 1.95, z: .72, x: .42, r: 4.6, sh: 3.6, hoof: 5.2, foot: 'pad' }, h: { top: 1.9, z: -.95, x: .4, r: 4.3, th: 3.4, hoof: 5, foot: 'pad', bend: .5 } }, J: { root: [0, 1.9, -.95], chest: [0, 1.9, 0], neck: [0, 2.4, 1.15], neck2: [0, 2.5, 1.4], head: [0, 2.6, 1.6], tr1: [0, 2.0, 2.18], tr2: [0, 1.15, 2.21], tail: [0, 2.2, -1.48] }, bump: (r, a, t) => .012 * n3(Math.cos(a) * 6, Math.sin(a) * 6, t * 60),
  eye: [.36, 2.55, 2.0, .028], nose: null, hoof: '#6f665e', legCol: (q) => mix('#6d6259', '#7f756b', smooth(.2, 1.4, q.y + warp(q, 4, .4))), col: (q) => mix(mix('#857b71', '#6a6058', smooth(.3, -.8, q.ny)), '#9c8672', .35 * (.5 + n3(q.x * 2, q.y * 2, q.z * 2))),
  more: (put, c) => { for (const s of [1, -1]) { const o = [[0, .5], [.3, .62], [.62, .5], [.8, .15], [.74, -.25], [.52, -.62], [.3, -.78], [.16, -.5], [.02, -.2]], c2 = new T.CatmullRomCurve3(o.map((p) => new T.Vector3(p[0] * s, p[1], 0)), true).getPoints(40).slice(0, 40).map((p) => [p.x, p.y]); let g = MK.slab(c2, .06, .025); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const d = Math.abs(P.getX(i)); P.setZ(i, P.getZ(i) - .22 * d * d + .05 * Math.sin(P.getY(i) * 7)); } g.computeVertexNormals(); g = finish(g, null, [s > 0 ? 'earL' : 'earR'], { col: (q) => (q.nz > 0 ? '#8d7f74' : '#756a61'), fur: .1 }); put(MK.at(g, s * .38, 2.5, 1.6, 0, -s * .25, 0, 1.12)); } both([[[[.17, 2.08, 2.16], [.24, 1.72, 2.36], [.24, 1.5, 2.66], [.2, 1.48, 2.98]], [.06, .055, .042, .008], 9]], (g) => c.horn(g, '#efe5cf', .35)); put(tuft(1.4, -1.5, 2.2, '#5e554d', c, 2)); } };

K.gator = { name: 'Alligator', size: 1, fur: .05, low: true, body: [B(-.9, .34, .08, .19, 0, 2.6), B(-.5, .4, .05, .29, .2, 2.8), B(0, .41, .04, .33, .6, 2.8), B(.4, .37, .06, .28, 1, 2.7), N(.7, .23, 0, .13, .14, .2, 1.6, 2.7), N(.95, .24, 0, .12, .13, .19, 3, 2.7), N(1.1, .25, 0, .11, .1, .18, 4, 2.7), N(1.3, .23, -4, .068, .075, .125, 4, 2.7), N(1.6, .205, 0, .042, .055, .088, 4, 2.8), N(1.8, .205, 0, .042, .05, .09, 4, 2.6), N(1.87, .2, 0, .02, .03, .05, 4)],
  legs: { f: { top: .27, z: .38, x: .36, r: .85, sh: .75, hoof: 1.0, foot: 'paw' }, h: { top: .28, z: -.6, x: .35, r: .95, th: .8, hoof: 1.05, foot: 'paw' } }, J: { root: [0, .22, -.6], chest: [0, .22, 0], neck: [0, .22, .6], neck2: [0, .23, .85], head: [0, .24, 1.02], tail: [0, .2, -.9] }, bump: (r, a, t) => (Math.sin(a) > .2 && r[7] < 3.6 ? .07 * Math.pow(Math.abs(Math.sin(a * 9)), 2) * (.5 + .5 * Math.sin(t * 120)) : 0),
  eye: [.1, .355, 1.13, .02], eyeCol: '#b59a3a', nose: null, hoof: '#2a2c20', legCol: () => '#3a3d2c', rough: .45, col: (q) => mix(mix('#2b2f22', '#454933', smooth(.3, .9, Math.abs(Math.sin(q.s * 26)) * smooth(0, .4, q.ny))), '#b8b08a', smooth(-.25, -.7, q.ny)),
  more: (put, c) => { put(skin([[0, .21, -.86, PI, .13, .13, .19, 0, 2.6], [0, .2, -1.3, PI, .12, .11, .14, .7, 2.6], [0, .19, -1.8, PI, .11, .08, .09, 1.4, 2.4], [0, .16, -2.3, PI, .1, .05, .045, 2, 2.2], [0, .13, -2.75, PI, .05, .02, .012, 2, 2]], ['root', 'tail', 'tail2'], c.o({ rough: .45, bump: (r, a, t) => (Math.sin(a) > .5 ? .16 * (.5 + .5 * Math.sin(t * 150)) : 0), col: (q) => mix('#2b2f22', '#454933', .5 + .5 * Math.sin(q.s * 24)) }))); for (const s of [1, -1]) put(part(MK.at(MK.ball(.04, .035, .05, 7), s * .085, .335, 1.12), 'head', '#33372a', { rough: .5 })); } };
K.sheep = { name: 'Sheep', size: .92, body: ramBody.map((r) => { const q = r.slice(); if (r[7] < 2.4) { q[4] *= 1.16; q[5] *= 1.12; q[6] *= 1.32; } return q; }), bump: (r, a, t) => (r[7] < 2.6 ? .07 * Math.abs(n3(Math.cos(a) * 5, Math.sin(a) * 5, t * 26)) : 0), legs: { f: { top: .8, z: .3, x: .12, r: .75, sh: .8 }, h: { top: .82, z: -.4, x: .12, r: .75, th: .8 } }, J: { root: [0, .74, -.4], chest: [0, .74, -.05], neck: [0, .82, .47], neck2: [0, .97, .65], head: [0, 1.12, .78], tail: [0, .8, -.6] },
  eye: [.068, 1.165, .885, .012], nose: [1.018, 1.09, .017], hoof: '#17130f', legCol: () => '#2a2420', col: (q) => (q.k > 3.2 ? '#2b2521' : mix('#efe8da', '#c9bfad', smooth(.2, -.6, q.ny))), more: (put) => { put(ear('earL', .07, 1.17, .79, .11, .034, -.1, 1.7, '#5a4a42', '#2b2521')); put(ear('earR', -.07, 1.17, .79, .11, .034, -.1, 1.7, '#5a4a42', '#2b2521')); } };
for (const k in K) K[k].id = k;

// ---------- one material for every coat ----------
// surf: roughness, how furry, how much pattern. Patterns: 1 stripes across the limb, 2 giraffe net, 3 rosettes, 4 spots.
// ---------- Longspur's own: horses, cattle, bison, coyote, jackrabbit ----------
const ZB = K.zebra;
// A horse stands on the zebra's frame with a stock horse's build: a deep chest, round quarters, a heavy neck, a longer
// head and thick legs, and it is a good deal bigger, so its back is level with a rider's eyes when he stands beside it.
// tack: a striped blanket, a stock saddle with stirrups and a bedroll, and a halter.
// o: body, top, belly, muz, leg, mane, sock, blaze, blanket, blanket2
const HB = [B(-.86, 1.12, .95, .07, 0), B(-.8, 1.27, .8, .2, 0), B(-.6, 1.36, .68, .285, 0), B(-.25, 1.3, .64, .285, .3), B(.1, 1.29, .62, .288, .7), B(.4, 1.37, .6, .26, 1),
  N(.6, 1.13, 25, .245, .285, .19, 1.4), N(.74, 1.3, 45, .195, .21, .135, 2), N(.88, 1.48, 48, .158, .166, .106, 2.6), N(.99, 1.6, 38, .132, .138, .094, 3.3), N(1.08, 1.67, 5, .118, .13, .094, 4), N(1.17, 1.65, -30, .102, .122, .09, 4),
  N(1.28, 1.56, -40, .08, .1, .07, 4), N(1.4, 1.45, -42, .064, .072, .058, 4), N(1.47, 1.385, -42, .055, .055, .055, 4), N(1.5, 1.355, -42, .024, .024, .028, 4)];
const HL = { f: { top: 1.1, z: .38, x: .155, r: 1.24, sh: 1.42 }, h: { top: 1.14, z: -.6, x: .15, r: 1.24, th: 1.45 } };
function horse(name, o, tack) {
  const body = (q) => { if (q.k > 3.8) { if (o.blaze && Math.abs(q.x) < .026 && q.ny > .15 && q.z > 1.08 && q.z < 1.42) return '#ece6da'; return mix(o.body, o.muz || '#1c1714', smooth(1.33, 1.44, q.z)); }
    const c = mix(mix(o.body, o.belly || o.body, smooth(-.2, -.9, q.ny)), o.top || o.body, .6 * smooth(.3, 1, q.ny)); return mix(c, '#000000', .06 + .1 * n3(q.x * 7, q.y * 7, q.z * 5)); };
  return { name, size: 1.24, horse: true, tack: !!tack, body: HB, legs: HL, J: ZB.J, eye: [.085, 1.662, 1.19, .019], nose: ZB.nose, hoof: o.hoof || '#1a1512', fur: .5,
    legCol: (q) => (o.sock && q.y < .3 ? '#e6dfd2' : mix(o.leg || o.body, o.body, smooth(.4, .8, q.y))), col: body,
    more: (put, c) => { put(ear('earL', .06, 1.75, 1.04, .15, .045, -.1, .3, o.body, '#2a241f')); put(ear('earR', -.06, 1.75, 1.04, .15, .045, -.1, .3, o.body, '#2a241f'));
      put(c.crest(5.3, 10.9, .13, .032, o.mane)); put(tuft(.98, -.84, 1.12, o.mane, c, 2.3));
      if (!tack) return;
      const bl = [2.5, 2.9, 3.3, 3.7, 4.1, 4.4].map((t) => { const r = ringAt(HB, t); r[4] += .016; r[5] += .016; r[6] += .016; return r; }), z0 = bl[0][2], z1 = bl[5][2], b1 = o.blanket || '#8f2f25', b2 = o.blanket2 || '#2b2f3a';
      put(skin(bl, BODY, c.o({ fur: 0, rough: .9, col: (q) => (q.v > -.12 ? (Math.abs(q.z - z0) < .04 || Math.abs(q.z - z1) < .04 || Math.sin(q.z * 46) > .55 ? b2 : b1) : Math.abs(q.z - (z0 + z1) / 2 - .06) < .05 ? '#2a1d14' : body(q)) })));
      const lea = '#5a3320', dark = '#2f1c12', sad = (g, bone, col, r) => put(part(g, bone || 'chest', col || lea, { rough: r || .62 }));
      sad(MK.at(MK.ball(.17, .05, .25, 10), 0, 1.335, -.13)); sad(MK.at(MK.ball(.3, .2, .2, 10), 0, 1.15, -.12), 'chest', dark); sad(MK.at(MK.ball(.075, .07, .05, 8), 0, 1.385, .1)); sad(MK.at(MK.ball(.024, .05, .024, 6), 0, 1.455, .11), 'chest', dark);
      sad(MK.at(MK.ball(.155, .085, .04, 8), 0, 1.395, -.37)); sad(MK.tube([[-.21, 1.375, -.47], [0, 1.39, -.47], [.21, 1.375, -.47]], .058, 8), 'root', '#7a735f', .95);
      both([[[[.29, 1.2, -.08], [.318, 1.02, .04], [.322, .87, .13]], .016, 5]], (g) => sad(g, 'chest', dark)); for (const sd of [1, -1]) sad(MK.at(MK.ball(.05, .022, .075, 6), sd * .322, .845, .15), 'chest', '#3b3a38', .4);
      const nb = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU; nb.push([Math.cos(a) * .078, 1.555 + Math.sin(a) * .102 * .77, 1.29 + Math.sin(a) * .102 * .64]); } sad(MK.tube(nb, .009, 4), 'head', dark);
      both([[[[.075, 1.56, 1.29], [.095, 1.64, 1.17], [.08, 1.752, 1.03]], .008, 4]], (g) => sad(g, 'head', dark)); } };
}
const COATS = { bay: { body: '#6b3f22', top: '#5a341c', belly: '#7a4a2a', leg: '#17120f', mane: '#15110e', blaze: 1, blanket: '#8f2f25', blanket2: '#2b2f3a' },
  chestnut: { body: '#8a4a25', top: '#7a3f1f', belly: '#96552d', leg: '#7a3f1f', mane: '#6d3618', sock: 1, blaze: 1, blanket: '#31506b', blanket2: '#d8cfb8' },
  black: { body: '#231d1a', top: '#1b1614', belly: '#2b2420', leg: '#15110f', mane: '#0f0c0b', blanket: '#a8792e', blanket2: '#3a2417' },
  palomino: { body: '#c79b5c', top: '#b88a4c', belly: '#d4ad72', leg: '#b88a4c', mane: '#efe5cf', muz: '#6b5038', sock: 1, blanket: '#4a5b3f', blanket2: '#d8cfb8' },
  grey: { body: '#a39d94', top: '#8f8981', belly: '#b8b2a8', leg: '#4a4541', mane: '#d7d2c8', muz: '#3a3532', blanket: '#6b2f3a', blanket2: '#1f1c1a' } };
for (const k in COATS) { K['horse_' + k] = horse('Horse', COATS[k], true); K['mustang_' + k] = horse('Mustang', COATS[k], false); }
K.steer = Object.assign({}, K.buffalo, { name: 'Longhorn', size: .93, fur: .35, legCol: (q) => mix('#3a2a20', '#7a4526', smooth(.3, .9, q.y)),
  col: (q) => { const base = mix('#8a4d28', '#693a1e', .5 + .5 * n3(q.x * 2.2, q.y * 2.2, q.z * 2.2)), w = q.k > 3.5 ? smooth(.1, .6, q.ny) : smooth(.22, .5, n3(q.x * 1.7 + 3, q.y * 1.7, q.z * 1.3 + 9)) * .95; return mix(base, '#e6dfd2', clamp(w, 0, 1)); },
  more: (put, c) => { put(ear('earL', .14, 1.14, 1.24, .22, .07, .1, 1.85, '#7a4526', '#3a2a20')); put(ear('earR', -.14, 1.14, 1.24, .22, .07, .1, 1.85, '#7a4526', '#3a2a20'));
    both([[[[.0, 1.36, 1.3], [.16, 1.38, 1.3], [.4, 1.4, 1.29], [.66, 1.46, 1.3], [.86, 1.6, 1.33], [.94, 1.78, 1.36]], [.058, .056, .05, .04, .026, .004], 9]], (g) => c.horn(g, (q) => mix('#d8cdb4', '#2a221c', smooth(.6, .9, Math.abs(q.x)))));
    put(tuft(.8, -1.0, 1.2, '#3a2a20', c, 1.2)); } });
K.bison = Object.assign({}, K.buffalo, { name: 'Bison', size: 1.02, fur: 1,
  body: K.buffalo.body.map((r) => { const q = r.slice(), d = .15 * Math.exp(-Math.pow((r[2] - .4) / .42, 2)) * (r[7] <= 1.35 ? 1 : .4); q[1] += d / 2; q[4] += d / 2; q[5] += d / 2; return q; }),
  bump: (r, a, t) => (r[7] > .45 && r[7] < 3.9 ? .055 * Math.abs(n3(Math.cos(a) * 4, Math.sin(a) * 4, t * 26)) : .012 * n3(Math.cos(a) * 6, Math.sin(a) * 6, t * 40)),
  legCol: () => '#241811', col: (q) => mix(mix('#5e422c', '#2b1d15', smooth(-.35, .3, q.z)), '#000000', .1 + .12 * n3(q.x * 6, q.y * 6, q.z * 6)),
  more: (put, c) => { put(ear('earL', .15, 1.14, 1.22, .16, .06, .1, 1.85, '#2b1d15', '#1a120d')); put(ear('earR', -.15, 1.14, 1.22, .16, .06, .1, 1.85, '#2b1d15', '#1a120d'));
    both([[[[.1, 1.3, 1.29], [.2, 1.31, 1.28], [.27, 1.4, 1.27], [.24, 1.5, 1.26]], [.046, .042, .03, .005], 8]], (g) => c.horn(g, '#1c1815')); put(tuft(.55, -1.0, 1.2, '#241811', c, 1.2)); } });
K.coyote = Object.assign({}, K.wolf, { name: 'Coyote', size: .72, eyeCol: '#b8862c', legCol: (q) => mix('#b89a72', '#8f7352', smooth(.2, .6, q.y)), col: pelt('#5c4b3a', '#a48864', '#e2d5bc'),
  more: (put, c) => { dogEars('#b89a72', '#4a3a2c', [.057, .93, .735, .125, .044])(put); put(brush(-.53, .67, .5, .075, (q) => mix('#a48864', '#2b221b', smooth(.7, .95, q.t)), c, .8)); } });
K.jackrabbit = hare('Jackrabbit', '#75624a', '#a38c6c', '#e0d4bd', '#1f1814');

const U = { uThermal: { value: 0 }, uFill: { value: new T.Vector3() } }; // uFill: a little extra sky light, so animals stand out from the ground
const mats = {};
function material(pat, low) {
  const key = pat + (low ? 'l' : ''); if (mats[key]) return mats[key];
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uThermal = U.uThermal;
    s.vertexShader = 'attribute vec3 surf; attribute float along; varying vec3 vSurf; varying vec3 vRest; varying float vAlong;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = surf; vRest = position; vAlong = along;');
    s.fragmentShader = `varying vec3 vSurf; varying vec3 vRest; varying float vAlong; uniform float uThermal;
      float ah(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float an(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(ah(i), ah(i + vec3(1,0,0)), f.x), mix(ah(i + vec3(0,1,0)), ah(i + vec3(1,1,0)), f.x), f.y), mix(mix(ah(i + vec3(0,0,1)), ah(i + vec3(1,0,1)), f.x), mix(ah(i + vec3(0,1,1)), ah(i + vec3(1,1,1)), f.x), f.y), f.z); }
      vec2 vor(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(float(x), float(y), float(z)), c = i + g; vec3 o = vec3(ah(c), ah(c + 7.3), ah(c + 13.7)) * .8 + .1; float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(a, b); }
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${low ? '' : `{ vec3 fp = vRest * vec3(90., 70., 20.); float fw = length(fwidth(fp)); float fk = vSurf.y * (1. - smoothstep(.5, 2.2, fw)); float st = an(fp) * .6 + an(fp * 2.1 + 5.) * .4; diffuseColor.rgb *= 1. + (st - .5) * .75 * fk; diffuseColor.rgb *= .86 + .28 * an(vRest * 9.); }`}
      ${pat === 1 ? 'float st1 = sin(vAlong * 58. + 2.6 * (an(vRest * 4.) - .5) * 2.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .01, .009), smoothstep(-.05, .25, st1) * vSurf.z);' : ''}
      ${pat === 2 ? 'vec2 vv = vor(vRest * vec3(3.4, 3.4, 3.4)); float pc = smoothstep(.06, .16, vv.y - vv.x + .05 * an(vRest * 14.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.26, .1, .03) * (.75 + .5 * vv.x), pc * vSurf.z);' : ''}
      ${pat === 3 ? 'vec2 vv = vor(vRest * vec3(10., 10., 9.)); float rr = smoothstep(.14, .22, vv.x) * (1. - smoothstep(.34, .42, vv.x)) * smoothstep(.25, .5, an(vRest * 26.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .032, .03), rr * .85 * vSurf.z);' : ''}
      ${pat === 4 ? 'vec2 vv = vor(vRest * vec3(9., 9., 8.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .03, .02), (1. - smoothstep(.22, .34, vv.x)) * .8 * vSurf.z);' : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vSurf.x;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float rf = 1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.); totalEmissiveRadiance += diffuseColor.rgb * (rf * rf * rf * .55 * vSurf.y * LH_RIM + uFill * (.7 + .3 * normal.y)); }')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (uThermal > .5) { float h = .72 + .28 * clamp(dot(normalize(vViewPosition), normal), 0., 1.); h *= mix(.8, 1., vSurf.y); float d = exp(-length(vViewPosition) * .0011); gl_FragColor.rgb = mix(vec3(.2), mix(vec3(1., .62, .2), vec3(1., .97, .85), h * h), h * d); }');
    s.uniforms.uFill = U.uFill; s.fragmentShader = 'uniform vec3 uRim, uFill;\n#define LH_RIM uRim\n' + s.fragmentShader; s.uniforms.uRim = U.uRim;
    LS.gfx.inject(s);
  };
  m.customProgramCacheKey = () => 'lh-an' + key;
  return (mats[key] = m);
}
U.uRim = { value: new T.Vector3(1, .95, .85) };

// ---------- building ----------
const models = {};
function model(id, low) {
  const key = id + (low ? 'l' : ''); if (models[key]) return models[key];
  const s = K[id], q = { seg: low ? 10 : 18, sub: low ? 2 : 3 }, list = [], legs = { f: foreleg(s.legs.f), h: hindleg(s.legs.h) }, J = Object.assign({}, s.J);
  const o = (a) => Object.assign({}, q, { fur: s.fur, rough: s.rough }, a), put = (g) => { if (g) { if (!g.attributes.skinIndex) throw new Error('unfinished part'); list.push(g); } };
  const c = { o, crest: (a, b, h, w, col) => crest(s.body, a, b, h, w, col, BODY), horn: (g, col, r) => put(part(g, 'head', col, { rough: r || .55 })) };
  const zf = s.legs.f.z, zh = s.legs.h.z, sp = zf - zh, groove = (q) => { const c = MK.rgb(s.col(q)), side = smooth(.1, .7, Math.abs(q.nx)) * (q.k < 1.6 ? 1 : 0), d = 1 - .3 * side * MK.bump(q.z - (zf - .2 * sp), .075 * sp) - .26 * side * MK.bump(q.z - (zh + .27 * sp), .07 * sp) - .16 * side * MK.bump(q.z - (zf + .2 * sp), .06 * sp); return [c[0] * d, c[1] * d, c[2] * d]; };
  put(skin(s.body, BODY, o({ col: groove, bump: s.bump, pat: s.pat ? s.patF || 1 : 0 })));
  for (const w of ['f', 'h']) for (const sd of [1, -1]) {
    const L = legs[w], ch = w === 'f' ? ['chest', 'fU', 'fL', 'fF'] : ['root', 'hU', 'hM', 'hL'], S = sd > 0 ? 'L' : 'R', top = L.rings[0][0];
    const R = L.rings.map((r) => { const e = r.slice(); e[6] *= sd; return legRing(e); }), hoofY = L.rings[L.rings.length - 2][0] * 1.02;
    put(skin(R, ch.map((b, i) => (i ? b + S : b)), o({ seg: low ? 7 : 12, sub: 2, leg: top, s0: .3, pat: s.pat ? s.patLF || s.patL || 0 : 0, col: (p) => {
      if (p.y < hoofY && s.legs.f.foot !== 'paw') return s.hoof; const u = smooth(top * .6, top * .84, p.y), c = s.legCol(p); if (u <= 0) return c;
      return mix(c, s.col({ x: p.x, y: p.y, z: p.z, nx: p.nx, ny: Math.max(.1, p.ny), nz: 0, v: .1, k: w === 'f' ? 1 : 0, s: p.s, t: 0, a: 0 }), u); }, fur: (p) => (p.y < hoofY && s.legs.f.foot !== 'paw' ? 0 : s.fur == null ? 1 : s.fur) })));
    L.J.forEach((p, i) => { J[ch[i + 1] + S] = [p[0] * sd * .92, p[1], p[2]]; });
  }
  if (s.eye) for (const sd of [1, -1]) { put(part(MK.at(MK.ball(s.eye[3] * .8, s.eye[3], s.eye[3], low ? 6 : 9), sd * s.eye[0], s.eye[1], s.eye[2]), 'head', s.eyeCol ? (p) => (Math.hypot(p.y - s.eye[1], p.z - s.eye[2]) < s.eye[3] * .5 ? '#050404' : s.eyeCol) : '#0b0807', { rough: .12 })); }
  if (s.nose) put(part(MK.at(MK.ball(s.nose[2], s.nose[2] * .8, s.nose[2] * .55, 8), 0, s.nose[0], s.nose[1]), 'head', '#120e0c', { rough: .35 }));
  if (s.more) s.more(put, c);
  J.tr1 = J.tr1 || J.head; J.tr2 = J.tr2 || J.tr1; J.tail = J.tail || J.root; J.tail2 = J.tail2 || [0, J.tail[1] - .2 * (J.root[1] || 1), J.tail[2] - .12]; J.earL = [.06, J.head[1], J.head[2]]; J.earR = [-.06, J.head[1], J.head[2]];
  if (id === 'gator') J.tail2 = [0, .18, -1.6]; if (K[id].name === 'Fox') J.tail2 = [0, .3, -.42]; if (id === 'wolf' || id === 'leopard') J.tail2 = [0, J.tail[1] - .1, J.tail[2] - .2];
  const geo = pack(list), top = s.body[s.body.length - 1], P = geo.attributes.position; let maxY = 0, maxZ = 0, minZ = 0;
  for (let i = 0; i < P.count; i++) { maxY = Math.max(maxY, P.getY(i)); maxZ = Math.max(maxZ, P.getZ(i)); minZ = Math.min(minZ, P.getZ(i)); }
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, maxY * .45, (maxZ + minZ) / 2), Math.max(maxY, maxZ - minZ) * .85);
  // where shots count: a ball for the heart and lungs, and fatter shapes for the rest
  const ch = s.body.filter((r) => r[7] >= .55 && r[7] <= 1), cr = ch[Math.floor(ch.length / 2)], r2 = s.body.find((r) => r[7] >= 2) || cr, hd = s.body.filter((r) => r[7] === 4), hm = hd[Math.floor(hd.length * .35)];
  const hit = { vit: [0, cr[1] - cr[5] * .22, zf - .06 * (cr[2] - s.body[0][2])], vr: cr[5] * .62, body: [[0, s.body[2][1], s.body[2][2]], [0, cr[1], cr[2]]], br: (cr[5] + s.body[2][5]) / 2 * .98, neck: [s.J.neck, s.J.head], nr: r2[5] * .85, head: [0, hm[1], hm[2]], hr: Math.max(hm[4], hm[6]) * 1.35, muz: [0, top[1], top[2]] };
  // how far the neck has to swing down for the mouth to reach the ground
  let g0 = 0; if (!s.low) { const n = J.neck, n2 = J.neck2, h = J.head, m = [0, top[1], top[2]], rot = (p, c2, a) => { const y = p[1] - c2[1], z = p[2] - c2[2], C = Math.cos(a), Sn = Math.sin(a); return [0, c2[1] + y * C - z * Sn, c2[2] + y * Sn + z * C]; };
    for (g0 = 0; g0 < 2.3; g0 += .03) { let a = rot(m, h, -g0 * .32); a = rot(a, n2, g0 * .4); a = rot(a, n, g0 * .6); if (a[1] < .03 * s.size) break; } }
  return (models[key] = { geo, J, spec: s, legs, hit, graze: Math.min(g0, id === 'giraffe' ? .9 : 2.0), height: maxY, len: maxZ - minZ, tri: geo.index.count / 3 });
}

// ---------- the rig ----------
// Gait phases of [front left, front right, hind left, hind right] and how long each foot is down, for walk, trot, gallop
const GAIT = [{ p: [.25, .75, 0, .5], d: .64 }, { p: [0, .5, .5, 0], d: .37 }, { p: [.5, .62, 0, .1], d: .23 }];
const rx = (b, a) => { b.rotation.x = a; };
const ease = (a, b, k) => a + (b - a) * k;
class Rig {
  constructor(id, low) {
    const M = model(id, low), s = M.spec; this.M = M; this.id = id; this.spec = s; this.size = s.size;
    const bones = BN.map((n) => { const b = new T.Bone(); b.name = n; return b; }), J = M.J;
    BN.forEach((n, i) => { const p = PARENT[n], a = J[n], c = p ? J[p] : [0, 0, 0]; bones[i].position.set(a[0] - c[0], a[1] - c[1], a[2] - c[2]); if (p) bones[BI[p]].add(bones[i]); });
    this.B = {}; BN.forEach((n, i) => { this.B[n] = bones[i]; });
    this.mesh = new T.SkinnedMesh(M.geo, material(s.pat || 0, low)); this.mesh.add(bones[0]); bones[0].updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(bones)); this.mesh.castShadow = true; this.mesh.receiveShadow = !low; this.mesh.boundingSphere = M.geo.boundingSphere.clone();
    this.g = new T.Group(); this.g.add(this.mesh); this.g.scale.setScalar(s.size); this.g.rotation.order = 'YXZ';
    this.root0 = bones[0].position.clone(); this.rnd = Math.random() * 100; this.t = this.rnd; this.phase = Math.random();
    this.s = { v: 0, graze: 0, alert: 0, yaw: 0, pitch: 0, fall: 0, side: 1, lie: 0, gait: 0, turn: 0, charge: 0 }; this.c = Object.assign({}, this.s);
    this.L = [['f', 1], ['f', -1], ['h', 1], ['h', -1]].map(([w, sd]) => {
      const S = sd > 0 ? 'L' : 'R', n = w === 'f' ? ['fU', 'fL', 'fF'] : ['hU', 'hM', 'hL'], j = n.map((q) => J[q + S]), foot = [j[0][0], 0, M.legs[w].rings[M.legs[w].rings.length - 1][1]];
      const a = j[0], b = j[1], e = w === 'f' ? foot : j[2]; // the end the two upper bones reach for: the foot, or the hock
      return { w, sd, b: n.map((q) => this.B[q + S]), par: this.B[w === 'f' ? 'chest' : 'root'], J0: a, foot, l1: Math.hypot(b[1] - a[1], b[2] - a[2]), l2: Math.hypot(e[1] - b[1], e[2] - b[2]), a1: Math.atan2(b[2] - a[2], a[1] - b[1]), a2: Math.atan2(e[2] - b[2], b[1] - e[1]), can: w === 'h' ? [foot[1] - j[2][1], foot[2] - j[2][2]] : null };
    });
    this.lh = J.fUL[1];
  }
  // dt seconds, s: what it is doing (see this.s); everything eases toward it
  update(dt, s) {
    const c = this.c, B = this.B, k = 1 - Math.exp(-dt * 7), k2 = 1 - Math.exp(-dt * 3.2), z = this.size; this.t += dt; const t = this.t;
    c.v = s.v; c.graze = ease(c.graze, s.graze, k2); c.alert = ease(c.alert, s.alert, k); c.yaw = ease(c.yaw, s.yaw, k2); c.turn = ease(c.turn, s.turn, k2); c.charge = ease(c.charge, s.charge || 0, k2); c.lie = ease(c.lie, s.lie || 0, k2);
    const h = this.lh, vn = c.v / Math.sqrt(9.8 * h * z), want = vn < .75 ? 0 : vn < 1.7 ? 1 : 2; c.gait = ease(c.gait, want, k2);
    const gi = clamp(Math.floor(c.gait), 0, 1), gf = c.gait - gi, G0 = GAIT[gi], G1 = GAIT[gi + 1], duty = lerp(G0.d, G1.d, gf);
    const stride = h * (1.3 + 1.2 * Math.min(vn, 3.4)) * (this.id === 'hare' || this.id === 'snowhare' ? 1.5 : 1), move = smooth(.02, .3, c.v / z);
    if (c.v > .01) this.phase = (this.phase + dt * c.v / z / stride) % 1;
    const ph = this.phase, w2 = ph * TAU, gal = clamp(c.gait - 1, 0, 1), trot = clamp(1 - Math.abs(c.gait - 1), 0, 1), fall = s.fall, up = 1 - smooth(0, .5, fall), br = Math.sin(t * 1.7) * (1 - move);
    const lieY = c.lie * h * .62;
    const bob = (trot * .035 * Math.sin(w2 * 2) + gal * .06 * Math.sin(w2 + 2.2) + (1 - trot - gal) * .008 * Math.sin(w2 * 2)) * h * move, rock = (gal * .1 * Math.sin(w2 + .6)) * move, flex = gal * .16 * Math.sin(w2 + .2) * move;
    const r = B.root; r.position.set(this.root0.x, this.root0.y + bob * up - lieY - (1 - up) * h * .06, this.root0.z); r.rotation.set(rock * up, 0, 0); r.scale.set(1 + br * .006, 1 + br * .006, 1);
    B.chest.rotation.set(-flex * up + rock * -.5 * up, c.turn * .18, 0); B.chest.scale.setScalar(1 + br * .012);
    // head and neck
    const g = c.graze * (1 - move * .75) * this.M.graze, al = c.alert * (1 - c.graze), nod = (1 - gal) * move * .05 * Math.sin(w2 * 2 + .8) + gal * -.12 * Math.sin(w2 + .5) * move, chew = c.graze * .05 * Math.sin(t * 5.3) * (Math.sin(t * .7) > 0 ? 1 : 0), low = clamp(vn - .8, 0, 1) * .22, limp = smooth(.2, .9, fall);
    const ls = Math.sin(t * .37 + this.rnd) * .5 + Math.sin(t * .83) * .2, yaw = c.yaw + (1 - al) * (1 - move * .6) * (1 - c.graze) * ls * .55, ch = c.charge * .55;
    B.neck.rotation.set((g * .6 - al * .16 + nod + low + ch * .6) * up + limp * .25, yaw * .38, 0); B.neck2.rotation.set((g * .4 - al * .1 + chew - low * .3) * up + limp * .1, yaw * .32, 0); B.head.rotation.set((-g * .32 + al * .1 - nod - low * .7 + chew + ch * .3) * up - limp * .15 + s.pitch, yaw * .4, 0);
    if (this.id === 'elephant') { B.tr1.rotation.set(.12 * Math.sin(t * .9), .1 * Math.sin(t * .6), 0); B.tr2.rotation.set(-.25 + .3 * Math.sin(t * .7), .14 * Math.sin(t * .8), 0); }
    const fl = (o) => Math.pow(Math.max(0, Math.sin(t * 1.3 + o) * Math.sin(t * 3.1 + o * 2)), 6), big = this.id === 'elephant';
    B.earL.rotation.set(-.2 * al, big ? .28 * Math.sin(t * 1.4) : .5 * fl(1), big ? 0 : .35 * al + .3 * fl(1) - .5 * low * 2); B.earR.rotation.set(-.2 * al, big ? -.28 * Math.sin(t * 1.4) : -.5 * fl(4), big ? 0 : -.35 * al - .3 * fl(4) + .5 * low * 2);
    const tw = this.spec.low ? .28 * Math.sin(t * (.6 + c.v * 2)) : .28 * Math.sin(t * 2.1) * (Math.sin(t * .43 + this.rnd) > 0 ? 1 : .15); B.tail.rotation.set((.75 * clamp(vn - .5, 0, 1) + al * .25) * (this.spec.low ? 0 : 1), this.spec.low ? tw : 0, this.spec.low ? 0 : tw); B.tail2.rotation.set(.3 * clamp(vn - .5, 0, 1) * (this.spec.low ? 0 : 1), this.spec.low ? tw * 1.3 : 0, this.spec.low ? 0 : tw * .8);
    // legs
    for (let i = 0; i < 4; i++) {
      const L = this.L[i]; let o0 = G0.p[i], o1 = G1.p[i]; if (o1 - o0 > .5) o1 -= 1; if (o0 - o1 > .5) o0 -= 1;
      let p = (ph + lerp(o0, o1, gf)) % 1; if (p < 0) p += 1;
      const reach = stride * duty * .5 * move; let fz, fy, flexC = 0;
      if (p < duty) { const u = p / duty; fz = lerp(reach, -reach, u); fy = 0; flexC = L.w === 'h' ? lerp(-.1, .28, u) * move : 0; }
      else { const u = (p - duty) / (1 - duty), e = u * u * (3 - 2 * u), a = Math.sin(u * PI); fz = lerp(-reach, reach, e); fy = a * h * (.13 + .16 * Math.min(vn, 1.5)) * move; flexC = L.w === 'h' ? lerp(.28, -.1, e) * move + a * .5 * move : 0; }
      // the foot in the leg's own parent space: undo what the hips and chest have done
      const P = L.par, py = r.position.y - this.root0.y; let ty = L.foot[1] + fy - py - L.J0[1], tz = L.foot[2] + fz - L.J0[2];
      const pr = L.w === 'f' ? rock * up - flex * up - rock * .5 * up : rock * up; if (pr) { const jy = L.J0[1] - this.root0.y, jz = L.J0[2] - this.root0.z, ny = jy * Math.cos(pr) - jz * Math.sin(pr) - jy, nz = jy * Math.sin(pr) + jz * Math.cos(pr) - jz; ty -= ny * (L.w === 'f' ? 1 : 0); tz -= nz * (L.w === 'f' ? 1 : 0); const C = Math.cos(-pr), S = Math.sin(-pr), a = ty * C - tz * S; tz = ty * S + tz * C; ty = a; }
      let cA = 0; if (L.can) { cA = flexC - pr * .3; const C = Math.cos(cA), S = Math.sin(cA); ty -= L.can[0] * C - L.can[1] * S; tz -= L.can[0] * S + L.can[1] * C; }
      const d = clamp(Math.hypot(ty, tz), Math.abs(L.l1 - L.l2) + .01, (L.l1 + L.l2) * .999), A = Math.atan2(tz, -ty), q = Math.acos(clamp((L.l1 * L.l1 + d * d - L.l2 * L.l2) / (2 * L.l1 * d), -1, 1)), q2 = Math.acos(clamp((L.l2 * L.l2 + d * d - L.l1 * L.l1) / (2 * L.l2 * d), -1, 1));
      const b1 = A + q, b2 = A - q2; // both knees point forward: the front one is the wrist, the back one the stifle
      let r1 = -(b1 - L.a1), r2 = -(b2 - L.a2) - r1, r3 = L.can ? cA - (r1 + r2) : clamp(fy / h * 3.2, 0, 1.1) + (p < duty ? 0 : 0);
      if (c.lie > .01) { const f = c.lie; r1 = lerp(r1, L.w === 'f' ? -.7 : -1.0, f); r2 = lerp(r2, L.w === 'f' ? 2.2 : 1.9, f); r3 = lerp(r3, L.w === 'f' ? .3 : -1.6, f); }
      if (fall > 0) { const f = smooth(0, .8, fall), sw = Math.sin(i * 2.3 + this.rnd) * .22; r1 = lerp(r1, (L.w === 'f' ? -.35 : .3) + sw, f); r2 = lerp(r2, L.w === 'f' ? .5 + sw : -.1, f); r3 = lerp(r3, L.w === 'f' ? .35 : .1 + sw, f); }
      rx(L.b[0], r1); rx(L.b[1], r2); rx(L.b[2], r3);
      L.b[0].rotation.z = fall > 0 ? (L.sd * s.side > 0 ? .05 : -.18 * s.side) * smooth(.3, 1, fall) : 0;
    }
  }
  dispose() { this.mesh.skeleton.dispose(); }
}

// ---------- birds ----------
const BB = ['root', 'neck', 'head', 'wL', 'wL2', 'wR', 'wR2'];
const BIRDS = {
  goose: { name: 'Goose', size: 1.15, neck: 1, wing: .82, top: '#5c5148', side: '#8b7d6e', belly: '#d8cfc2', head: '#1c1917', tip: '#231f1c', bill: '#1a1715', cheek: '#f2ede4' },
  duck: { name: 'Duck', size: .78, neck: .55, wing: .62, top: '#5b4c40', side: '#a79e93', belly: '#cfc7ba', head: '#14492f', tip: '#2f2a27', bill: '#d9a53a', breast: '#5a3322', spec: '#2d4fa3' },
  swan: { name: 'Swan', size: 1.6, neck: 1.5, wing: .95, top: '#f4f4f1', side: '#fbfbf8', belly: '#ecebe6', head: '#fbfbf8', tip: '#efefec', bill: '#e08a24', cheek: null }
};
const birdModels = {};
function birdModel(id) {
  if (birdModels[id]) return birdModels[id];
  const s = BIRDS[id], e = s.neck, ch = ['root', 'neck', 'head'], q = { seg: 12, sub: 2 }, z0 = .24, Z = (z) => z0 + (z - z0) * e;
  const R = [[0, .045, -.52, 0, .012, .012, .085, 0, 3], [0, .045, -.42, 0, .022, .025, .062, 0, 2.4], [0, .025, -.22, 0, .075, .085, .09, 0, 2.1], [0, .005, 0, 0, .1, .11, .108, 0, 2.1], [0, .005, .17, 0, .08, .085, .082, .2, 2], [0, .018, Z(.29), .15, .045, .047, .045, .7, 2], [0, .045, Z(.42), .12, .029, .029, .028, 1.3, 2], [0, .062, Z(.55), .05, .028, .028, .026, 1.8, 2], [0, .072, Z(.55) + .065, 0, .037, .034, .033, 2, 2], [0, .068, Z(.55) + .115, -.1, .03, .03, .028, 2, 2], [0, .056, Z(.55) + .15, -.15, .014, .013, .02, 2, 2.4], [0, .047, Z(.55) + .205, -.12, .006, .006, .013, 2, 2]];
  const hz = Z(.55), list = [skin(R, ch, Object.assign({ rough: .7, fur: .5, col: (p) => { if (p.z > hz + .135) return s.bill; if (p.k > 1.75) return s.cheek && Math.abs(p.z - hz - .055) < .035 && p.v < .1 ? s.cheek : s.head; if (p.k > .55) return id === 'goose' || id === 'duck' ? (p.k > 1 || id === 'goose' ? s.head : '#efe9dd') : s.side; if (s.breast && p.z > .08) return s.breast; return p.z < -.4 ? (p.v > 0 ? s.tip : '#f1ede5') : mix(mix(s.belly, s.side, smooth(-.5, .1, p.ny)), s.top, smooth(.2, .8, p.ny)); } }, q))];
  for (const sd of [1, -1]) {
    const nu = 10, nv = 5, pos = [], idx = [], W = s.wing; // the wing: a thin cambered sheet, fingers of feather at the tip
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, x = .07 + u * W, le = .13 + .06 * Math.sin(u * PI * .9) - .2 * Math.pow(u, 2.2), ch2 = lerp(.3, .16, Math.pow(u, 1.4)) * (u > .96 ? .5 : 1), sc = v === 1 ? (i % 2 ? .035 : -.01) : 0; pos.push(sd * x, .055 + .035 * Math.sin(v * PI) * (1 - u) - .012 * u, le - v * ch2 + sc); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; if (sd > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const n = pos.length / 3; for (let i = 0; i < n; i++) pos.push(pos[i * 3], pos[i * 3 + 1] - .012, pos[i * 3 + 2]); const m = idx.length; for (let i = 0; i < m; i += 3) idx.push(idx[i] + n, idx[i + 2] + n, idx[i + 1] + n);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    finish(g, null, ['root'], { rough: .75, fur: .3, col: (p) => { const u = (Math.abs(p.x) - .07) / W, back = p.z < .13 - .16 - .2 * u * u; if (p.ny < 0) return mix(s.belly, s.tip, smooth(.55, .85, u)); if (s.spec && back && u > .2 && u < .55) return s.spec; return mix(back ? mix(s.side, s.tip, .5) : s.top, s.tip, smooth(.5, .8, u)); } });
    const A = g.attributes.skinIndex.array, Wt = g.attributes.skinWeight.array, P = g.attributes.position.array, a = 3 + (sd > 0 ? 0 : 2);
    for (let i = 0; i < P.length / 3; i++) { const u = (Math.abs(P[i * 3]) - .07) / W, w = smooth(.3, .55, u), in0 = smooth(0, .08, u); A[i * 4] = a; A[i * 4 + 1] = a + 1; A[i * 4 + 2] = 0; Wt[i * 4] = (1 - w) * in0; Wt[i * 4 + 1] = w * in0; Wt[i * 4 + 2] = 1 - in0; }
    list.push(g);
    const ey = part(MK.at(MK.ball(.006, .007, .007, 6), sd * .029, .078, hz + .085), 'root', '#0a0807', { rough: .15 }); ey.attributes.skinIndex.array.fill(0); for (let i = 0; i < ey.attributes.position.count; i++) ey.attributes.skinIndex.array[i * 4] = 2; list.push(ey);
  }
  list[0].attributes.skinIndex.array.forEach((v, i, a) => { a[i] = [0, 1, 2][v === BI.root ? 0 : v === BI.neck ? 1 : v === BI.head ? 2 : 0]; });
  const geo = pack(list), W = s.wing; geo.boundingSphere = new T.Sphere(new T.Vector3(), 1.3);
  return (birdModels[id] = { geo, J: { root: [0, 0, 0], neck: [0, .015, .22], head: [0, .065, hz + .02], wL: [.07, .055, 0], wL2: [.07 + W * .42, .05, 0], wR: [-.07, .055, 0], wR2: [-.07 - W * .42, .05, 0] }, spec: s });
}
class BirdRig {
  constructor(id) {
    const M = birdModel(id), bones = BB.map(() => new T.Bone()), J = M.J; this.id = id; this.spec = M.spec; this.size = M.spec.size;
    BB.forEach((n, i) => { const p = { neck: 0, head: 1, wL: 0, wL2: 3, wR: 0, wR2: 5 }[n], a = J[n], c = p == null ? [0, 0, 0] : J[BB[p]]; bones[i].position.set(a[0] - c[0], a[1] - c[1], a[2] - c[2]); if (p != null) bones[p].add(bones[i]); });
    this.b = bones; this.mesh = new T.SkinnedMesh(M.geo, material(0, false)); this.mesh.add(bones[0]); bones[0].updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(bones)); this.mesh.castShadow = false; this.mesh.boundingSphere = M.geo.boundingSphere.clone();
    this.g = new T.Group(); this.g.add(this.mesh); this.g.scale.setScalar(this.size); this.g.rotation.order = 'YXZ'; this.t = Math.random() * 9; this.rate = 3.1 / Math.sqrt(this.size);
  }
  update(dt, s) {
    this.t += dt; const w = this.t * TAU * this.rate * (s.fast || 1), f = s.fall || 0, gl = s.glide || 0, a = Math.sin(w) * .72 * (1 - f) * (1 - gl) + .1 + gl * .12, b = Math.sin(w - 1.0) * .5 * (1 - f) * (1 - gl) - .08 - gl * .05, B = this.b, fold = f * (1.0 + .3 * Math.sin(this.t * 17));
    B[3].rotation.set(0, fold * .5, a + fold * .9); B[4].rotation.set(0, fold * .9, b + fold * .4); B[5].rotation.set(0, -fold * .5, -a - fold * .7); B[6].rotation.set(0, -fold * .9, -b - fold * .5);
    B[0].position.y = -Math.sin(w) * .035 * (1 - f) * (1 - gl); B[1].rotation.x = f * .5; B[2].rotation.x = -.05 + f * .3;
  }
  dispose() { this.mesh.skeleton.dispose(); }
}
return { KINDS: K, BIRDS, model, birdModel, Rig, BirdRig, U, material };
};
})();
