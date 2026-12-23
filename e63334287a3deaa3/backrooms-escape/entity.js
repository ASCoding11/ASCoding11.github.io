/* Backrooms Escape: the entity. A starved thing 2.8 m tall that stoops under the ceiling, grown rather than built: each
   part is a list of soft shapes (tapering limbs and lumps that melt into each other, and hollows cut out of them), and
   `flesh` finds the skin round the lot, so shoulders, ribs, knuckles and eye sockets are one surface with no seams. The
   body is skinned to bones that index.html turns (the names and pivots are the old ones: legs at the hip, `upper`
   leaning from the hip, arms, neck, head, jaw), plus knees, elbows, wrists and ankles.
   It is black, and wet, so far off it is a silhouette; only the face is grey, and that fades to black at its edges.
   BE.entity() -> { root, bones, face (lights it up: 0 to 1), body, grow(ms), ghost() } */
(function () {
'use strict';
const T = window.THREE, BE = window.BE;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- soft shapes ----------
// limb(a, b, ra, rb): from a to b, ra thick at a and rb at b. lump(c, r, turn): an ellipsoid. k: how far it melts into
// what came before; cut: take it away instead. b: the bone it hangs on.
const limb = (a, b, ra, rb, k, o) => Object.assign({ t: 0, a, b, ra, rb: rb === undefined ? ra : rb, k: k === undefined ? 0.02 : k }, o);
const lump = (c, r, k, o) => Object.assign({ t: 1, c, r, k: k === undefined ? 0.02 : k }, o);
function ready(list, mats) { // into one space, with a ball round each to skip it by
  const v = new T.Vector3(), out = [];
  for (const s of list) {
    const M = s.bone !== undefined && mats ? mats[s.bone] : null, put = (p) => { v.set(p[0], p[1], p[2]); if (M) v.applyMatrix4(M); return [v.x, v.y, v.z]; }, q = Object.assign({}, s);
    if (s.t === 0) { q.a = put(s.a); q.b = put(s.b); q.d = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]]; q.L = q.d[0] ** 2 + q.d[1] ** 2 + q.d[2] ** 2 || 1e-9; q.m = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, (q.a[2] + q.b[2]) / 2]; q.R = Math.sqrt(q.L) / 2 + Math.max(s.ra, s.rb); }
    else { q.c = put(s.c); q.m = q.c; q.R = Math.max(...s.r); const e = new T.Matrix4().makeRotationFromEuler(new T.Euler(...(s.turn || [0, 0, 0]))); if (M) e.premultiply(new T.Matrix4().extractRotation(M)); const E = e.elements; q.E = [E[0], E[1], E[2], E[4], E[5], E[6], E[8], E[9], E[10]]; }
    out.push(q);
  }
  return out;
}
function dist1(s, x, y, z) {
  if (s.t === 0) { const px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2], t = clamp((px * s.d[0] + py * s.d[1] + pz * s.d[2]) / s.L, 0, 1); const qx = px - s.d[0] * t, qy = py - s.d[1] * t, qz = pz - s.d[2] * t; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (s.ra + (s.rb - s.ra) * t); }
  const px = x - s.c[0], py = y - s.c[1], pz = z - s.c[2], E = s.E, a = (px * E[0] + py * E[1] + pz * E[2]) / s.r[0], b = (px * E[3] + py * E[4] + pz * E[5]) / s.r[1], c = (px * E[6] + py * E[7] + pz * E[8]) / s.r[2];
  const k0 = Math.sqrt(a * a + b * b + c * c), A = a / s.r[0], B = b / s.r[1], D = c / s.r[2], k1 = Math.sqrt(A * A + B * B + D * D); return k1 < 1e-9 ? -Math.min(...s.r) : k0 * (k0 - 1) / k1;
}
function dist(P, x, y, z, more) {
  let d = 1;
  for (let i = 0; i < P.length; i++) {
    const s = P[i], e = dist1(s, x, y, z), k = s.k;
    if (s.cut) { const h = Math.max(k - Math.abs(d + e), 0) / k; d = Math.max(d, -e) + h * h * k * 0.25; }
    else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
  }
  return more ? more(x, y, z, d) : d;
}
// the skin round a list of shapes, as triangles with cells `u` metres wide. o: more(x, y, z, d) to roughen it,
// look(p, n, ao, near) -> [r, g, b, rough] (linear), bones: how many (then every point gets its weights)
// It works in steps (it stops at each `yield`), so a slow computer can grow one behind the menu.
function* flesh(P, u, o) {
  o = o || {}; const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const s of P) if (!s.cut) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], s.m[i] - s.R - 0.02); hi[i] = Math.max(hi[i], s.m[i] + s.R + 0.02); }
  const B = 4, nb = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / u / B)), n = nb.map((q) => q * B + 1), nx = n[0], ny = n[1], F = new Float32Array(nx * ny * n[2]).fill(1), hd = u * B * 0.87, act = [];
  for (let bz = 0; bz < nb[2]; bz++) for (let by = 0; by < nb[1]; by++) for (let bx = 0; bx < nb[0]; bx++) {
    if (!bx) yield;
    const cx = lo[0] + (bx + 0.5) * B * u, cy = lo[1] + (by + 0.5) * B * u, cz = lo[2] + (bz + 0.5) * B * u, near = [], wide = []; let any = false;
    for (const s of P) { const ax = cx - s.m[0], ay = cy - s.m[1], az = cz - s.m[2], r = Math.sqrt(ax * ax + ay * ay + az * az) - s.R - hd - s.k; if (r < 0.07) wide.push(s); if (r < 0.012) { near.push(s); if (!s.cut) any = true; } }
    if (!any) continue; const d = dist(near, cx, cy, cz, o.more); if (d > hd * 1.35 + 0.012) continue; const deep = d < -hd * 1.35 - 0.012;
    if (!deep) act.push([bx, by, bz, near, wide]);
    for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const q = bx * B + i + nx * (by * B + j + ny * (bz * B + k)); if (deep) { if (F[q] === 1) F[q] = -1; } else F[q] = dist(near, lo[0] + (bx * B + i) * u, lo[1] + (by * B + j) * u, lo[2] + (bz * B + k) * u, o.more); }
  }
  const id = new Map(), pos = [], nrm = [], col = [], mat = [], si = [], sw = [], ix = [], sx = 1, sy = nx, sz = nx * ny, OFF = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  let turn = 0; for (const [bx, by, bz, near, wide] of act) for (let k = (++turn % 4 || (yield), 0); k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const x = bx * B + i, y = by * B + j, z = bz * B + k, q = x + nx * (y + ny * z); let m = 0; for (let c = 0; c < 8; c++) if (F[q + OFF[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let ax = 0, ay = 0, az = 0, c = 0;
    for (const [a, b] of ED) { if ((m >> a & 1) === (m >> b & 1)) continue; const va = F[q + OFF[a]], t = va / (va - F[q + OFF[b]]); ax += mix(a & 1, b & 1, t); ay += mix(a >> 1 & 1, b >> 1 & 1, t); az += mix(a >> 2, b >> 2, t); c++; }
    let px = lo[0] + (x + ax / c) * u, py = lo[1] + (y + ay / c) * u, pz = lo[2] + (z + az / c) * u, gx = 0, gy = 0, gz = 0; const e = u * 0.35;
    for (let r = 0; r < 2; r++) { gx = dist(near, px + e, py, pz, o.more) - dist(near, px - e, py, pz, o.more); gy = dist(near, px, py + e, pz, o.more) - dist(near, px, py - e, pz, o.more); gz = dist(near, px, py, pz + e, o.more) - dist(near, px, py, pz - e, o.more); const g = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= g; gy /= g; gz /= g; if (!r) { const d = clamp(dist(near, px, py, pz, o.more), -u * 0.4, u * 0.4); px -= gx * d; py -= gy * d; pz -= gz * d; } }
    let ao = 1; for (const h of [0.012, 0.03, 0.065]) ao -= Math.max(0, h - dist(wide, px + gx * h, py + gy * h, pz + gz * h)) / h * 0.3;
    id.set(q, pos.length / 3); pos.push(px, py, pz); nrm.push(gx, gy, gz); const L = o.look ? o.look([px, py, pz], [gx, gy, gz], clamp(ao, 0, 1), near) : [1, 1, 1, 0.5]; col.push(L[0], L[1], L[2]); mat.push(L[3], 0, L[4] || 0);
    if (o.bones) { const w = new Map(); for (const s of near) if (!s.cut) { const d = Math.exp(-Math.max(0, dist1(s, px, py, pz)) / (s.w || 0.016)); w.set(s.bone, Math.max(w.get(s.bone) || 0, d)); } const l = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4); while (l.length < 4) l.push([0, 0]); const t = l.reduce((a, b) => a + b[1], 0) || 1; for (const [b, v] of l) { si.push(b); sw.push(v / t); } }
  }
  yield; const face = (a, b, c, d, flip) => { const v = [id.get(a), id.get(b), id.get(c), id.get(d)]; if (v.includes(undefined)) return; if (flip) ix.push(v[0], v[2], v[1], v[0], v[3], v[2]); else ix.push(v[0], v[1], v[2], v[0], v[2], v[3]); };
  for (const q of id.keys()) { // each grid line the skin crosses has four cells round it
    const x = q % nx, y = (q / nx | 0) % ny, z = q / sz | 0, s = F[q] < 0;
    if (y && z && s !== F[q + sx] < 0) face(q, q - sy, q - sy - sz, q - sz, !s); if (x && z && s !== F[q + sy] < 0) face(q, q - sz, q - sx - sz, q - sx, !s); if (x && y && s !== F[q + sz] < 0) face(q, q - sx, q - sx - sy, q - sy, !s);
  }
  return { pos, nrm, col, mat, si, sw, ix };
}
function join(list) { // several of the above (or parts with one bone) -> one geometry
  const g = new T.BufferGeometry(), A = { pos: [], nrm: [], col: [], mat: [], si: [], sw: [], ix: [] }; const skinned = list.some((m) => m.si && m.si.length);
  for (const m of list) { const b = A.pos.length / 3, n = m.pos.length / 3; for (const k of ['pos', 'nrm', 'col', 'mat']) for (const v of m[k]) A[k].push(v); for (const i of m.ix) A.ix.push(i + b); if (skinned) { if (m.si && m.si.length) { for (const v of m.si) A.si.push(v); for (const v of m.sw) A.sw.push(v); } else for (let i = 0; i < n; i++) { A.si.push(m.bone || 0, 0, 0, 0); A.sw.push(1, 0, 0, 0); } } }
  g.setAttribute('position', new T.Float32BufferAttribute(A.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(A.nrm, 3)); g.setAttribute('color', new T.Float32BufferAttribute(A.col, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(A.mat, 3));
  if (skinned) { g.setAttribute('skinIndex', new T.Uint16BufferAttribute(A.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(A.sw, 4)); } g.setIndex(A.ix); g.computeBoundingSphere(); return g;
}

// ---------- its skin ----------
const VERT = `attribute vec3 aM;varying vec3 vP,vN,vR,vO,vC,vM;
#include <common>
#include <skinning_pars_vertex>
void main(){
#include <skinbase_vertex>
vec3 objectNormal=normal;vec3 transformed=position;vR=position;vO=normal;vC=color;vM=aM;
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=mat3(modelMatrix)*objectNormal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG = `varying vec3 vP,vN,vR,vO,vC,vM;uniform float uLit;
vec2 grain(vec2 u){return texture2D(tNoise,u).rb*.65+texture2D(tNoise,u*2.7+.4).ga*.35;}
void main(){vec3 n=normalize(vN),v=normalize(uEye-vP),b=abs(normalize(vO));b=b*b*b;b/=b.x+b.y+b.z;vec3 c=vC;float ro=vM.x;
vec2 g=grain(vR.zy*vec2(3.4,2.1))*b.x+grain(vR.xz*3.1)*b.y+grain(vR.xy*vec2(3.4,2.1))*b.z;
c*=.62+.76*g.x;ro=clamp(ro+(g.y-.5)*.34,.12,1.);
#ifdef FINE
vec3 q=vec3(dFdx(g.x),dFdy(g.x),0.);vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,n),r2=cross(n,dx);float de=dot(dx,r1);vec3 gr=sign(de)*(q.x*r1+q.y*r2);n=normalize(abs(de)*n-gr*.011);
#endif
vec3 d,s;lightAt(vP,n,v,ro,d,s);
gl_FragColor=vec4(show(c*(d+uLit*(.35+.65*max(dot(n,v),0.)))+s*(.42+uLit)+c*vM.z,vP),1.);}`;

BE.entity = function (o) { // { HIP, LEAN, MOUTH, headAt: Vector3, coarse }
  const { HIP, LEAN, MOUTH, headAt } = o, u = o.coarse ? 1.5 : 1, root = new T.Group(), bones = [], B = {};
  const bone = (name, parent, x, y, z) => { const b = new T.Bone(); b.position.set(x, y, z); (parent || root).add(b); b.name = name; B[name] = b; bones.push(b); return b; };
  const TH = 0.7, SH = HIP - TH - 0.045, UA = 0.79, FA = 0.83;
  bone('hip', null, 0, HIP, 0);
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) { bone('leg' + n, null, s * 0.09, HIP, 0); bone('knee' + n, B['leg' + n], 0, -TH, 0); bone('foot' + n, B['knee' + n], 0, -SH, 0); }
  bone('upper', null, 0, HIP, 0);
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) { bone('arm' + n, B.upper, s * 0.2, 0.92, 0); bone('elbow' + n, B['arm' + n], 0, -UA, 0); bone('hand' + n, B['elbow' + n], 0, -FA, 0); }
  bone('neck', B.upper, 0, 0.96, -0.02); const head = bone('head', B.neck, headAt.x, headAt.y, headAt.z), ID = (n) => bones.indexOf(B[n]);
  // the shapes are laid out standing straight with the arms held away from the body
  B.armL.rotation.z = -0.62; B.armR.rotation.z = 0.62; root.updateMatrixWorld(true); const M = bones.map((b) => b.matrixWorld.clone());
  const S = [], on = (n, ...l) => { for (const s of l) { s.bone = ID(n); S.push(s); } };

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
  const face = { value: 0 }, skin = BE.mat(FRAG, { vert: VERT, u: { uLit: face }, more: { vertexColors: true } }), none = BE.flesh.none;
  const body = new T.SkinnedMesh(none(), skin); root.add(body); body.bind(new T.Skeleton(bones), new T.Matrix4()); body.frustumCulled = false; body.layers.enable(1);
  const growBody = function* () {
  const parts = [yield* flesh(BODY, 0.0145 * u, { more: ribs, look: dark, bones: bones.length })];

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
  body.geometry = join(parts); body.boundingSphere = null; };

  // ---------- the head ----------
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
  const jaw = new T.Bone(); jaw.position.set(0, MOUTH, 0.065); head.add(jaw);
  const JD = []; for (const s of [-1, 1]) JD.push(limb([s * 0.060, 0.022, 0.006], [s * 0.066, -0.034, -0.03], 0.0085, 0.0145, 0.015), limb([s * 0.066, -0.034, -0.03], [s * 0.046, -0.032, -0.125], 0.0145, 0.0125, 0.015), limb([s * 0.046, -0.032, -0.125], [0, -0.034, -0.158], 0.0125, 0.0145, 0.015));
  JD.push(limb([0, -0.042, -0.152], [0.002, -0.066, -0.146], 0.018, 0.013, 0.024), lump([0, -0.046, -0.085], [0.05, 0.012, 0.075], 0.02), limb([-0.05, -0.05, -0.05], [0, -0.062, -0.13], 0.009, 0.008, 0.02), limb([0.05, -0.05, -0.05], [0, -0.062, -0.13], 0.009, 0.008, 0.02));
  const chin = (p, n, ao) => { const g = step(-0.06, -0.14, p[2]) * (1 - step(0.02, 0.062, Math.abs(p[0]))), i = step(0.2, 0.8, n[1]); const a = mix(0.012, 0.13, g) * (0.15 + 0.85 * ao * ao) * (1 - 0.8 * i); return [a * (1 + i * 0.3), a * (0.92 - i * 0.55), a * (0.78 - i * 0.5), 0.34]; };
  const growJaw = function* () { return [yield* flesh(ready(JD), 0.0066 * u, { look: chin }), yield* flesh(ready([limb([0, -0.034, -0.03], [0.004, -0.028, -0.09], 0.016, 0.0135, 0.02), limb([0.004, -0.028, -0.09], [0.012, -0.022, -0.138], 0.0125, 0.006, 0.015)]), 0.008 * u, { look: (p, n, ao) => [0.040 * ao, 0.011 * ao, 0.010 * ao, 0.22] })]; };
  // teeth: curved needles in a gum, uneven, some missing, a few far too long
  const teeth = function* (up, seed) {
    const r = BE.rng(seed), out = { pos: [], nrm: [], col: [], mat: [], ix: [], si: [], sw: [] }, N = 21, arc = (t) => { const a = (t - 0.5) * 2.5; return up ? [Math.sin(a) * 0.048, MOUTH + 0.013, -0.052 - Math.cos(a) * 0.040] : [Math.sin(a) * 0.05, -0.022, -0.112 - Math.cos(a) * 0.05]; };
    const ring = (c, w, ax, q, m) => { for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832, nx = Math.cos(a), nz = Math.sin(a); out.pos.push(c[0] + nx * w, c[1], c[2] + nz * w); out.nrm.push(nx, 0.15 * ax, nz); out.col.push(...q); out.mat.push(m, 0, 0); } };
    for (let i = 0; i < N; i++) { if (r() < 0.1) continue; const t = (i + 0.5 + (r() - 0.5) * 0.5) / N, c = arc(t), mid = 1 - Math.abs(t - 0.5) * 2, L = (0.022 + r() * 0.016 + (r() < 0.24 ? 0.022 + r() * 0.012 : 0)) * (0.65 + 0.5 * mid), w = 0.0042 + r() * 0.0022, dir = up ? -1 : 1, bx = (r() - 0.5) * 0.35, bz = up ? 0.35 : 0.2 + r() * 0.2, b = out.pos.length / 3; for (let j = 0; j < 4; j++) { const f = [0, 0.35, 0.72, 1][j], y = dir * L * f; ring([c[0] + bx * L * f * f, c[1] + y - dir * 0.004, c[2] + bz * L * f * f], w * [1.1, 0.95, 0.55, 0.06][j], dir, [[0.10, 0.045, 0.025], [0.24, 0.19, 0.10], [0.34, 0.30, 0.19], [0.42, 0.38, 0.27]][j], 0.24); }
      for (let j = 0; j < 3; j++) for (let k = 0; k < 6; k++) { const a = b + j * 6 + k, c1 = b + j * 6 + (k + 1) % 6; if (up) out.ix.push(a, a + 6, c1, c1, a + 6, c1 + 6); else out.ix.push(a, c1, a + 6, c1, c1 + 6, a + 6); } }
    const G = []; for (let i = 0; i < 12; i++) G.push(limb(arc(i / 12), arc((i + 1) / 12), 0.0068, 0.0068, 0.006)); const g = yield* flesh(ready(G), 0.0058 * u, { look: (p, n, ao) => [0.024 * ao, 0.0075 * ao, 0.0065 * ao, 0.24] }); return [out, g];
  };
  const headM = new T.Mesh(none(), skin); head.add(headM); const jawM = new T.Mesh(none(), skin); jaw.add(jawM); headM.layers.enable(1); jawM.layers.enable(1);
  const grower = (function* () { headM.geometry = join([yield* flesh(ready(HD), 0.0066 * u, { more: wrinkle, look: paint }), ...yield* teeth(true, 51)]); yield; const l = yield* growJaw(); jawM.geometry = join([...l, ...yield* teeth(false, 77)]); yield* growBody(); })();
  // strings of skin across the torn corners of the mouth: one end on the skull, one on the jaw, so they stretch as it opens
  { const q = { pos: [], nrm: [], col: [], mat: [], si: [], sw: [], ix: [] }, r = BE.rng(19); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 0.03 - i * 0.017 + r() * 0.006, a = [s * (0.066 - i * 0.0035), MOUTH + 0.018 + r() * 0.01, z], b = [s * (0.066 - i * 0.004), MOUTH - 0.03, z - 0.004 + r() * 0.01], w = 0.0022 + r() * 0.003, base = q.pos.length / 3, n = 7; for (let j = 0; j < n; j++) { const t = j / (n - 1), th = w * (0.35 + 1.5 * Math.pow(Math.abs(t - 0.5) * 2, 2)); for (let k = 0; k < 5; k++) { const an = k / 5 * 6.2832; q.pos.push(mix(a[0], b[0], t) + Math.cos(an) * th, mix(a[1], b[1], t), mix(a[2], b[2], t) + Math.sin(an) * th * 1.6); q.nrm.push(Math.cos(an), 0, Math.sin(an)); q.col.push(0.032, 0.0115, 0.009); q.mat.push(0.22, 0, 0); q.si.push(0, 1, 0, 0); q.sw.push(1 - t, t, 0, 0); } if (j) for (let k = 0; k < 5; k++) { const x = base + (j - 1) * 5 + k, y = base + (j - 1) * 5 + (k + 1) % 5; q.ix.push(x, x + 5, y, y, x + 5, y + 5); } } }
    { const n = 17, h = 5, b = q.pos.length / 3; for (let i = 0; i < n; i++) for (let j = 0; j < h; j++) { const a = (i / (n - 1) - 0.5) * 3.7, t = j / (h - 1), w = 0.060 - 0.022 * t * t, x = Math.sin(a) * w, z = 0.012 - 0.012 * t * t + Math.cos(a) * (0.055 - 0.02 * t * t); q.pos.push(x, MOUTH + 0.028 - t * 0.078, z); q.nrm.push(-Math.sin(a), 0, -Math.cos(a)); q.col.push(0.010, 0.0032, 0.003); q.mat.push(0.3, 0, 0); q.si.push(0, 1, 0, 0); q.sw.push(1 - t, t, 0, 0); if (i && j) { const x1 = b + i * h + j, x0 = x1 - h; q.ix.push(x0 - 1, x0, x1, x0 - 1, x1, x1 - 1, x0 - 1, x1, x0, x0 - 1, x1 - 1, x1); } } }
    root.updateMatrixWorld(true); const m = new T.SkinnedMesh(join([q]), skin); head.add(m); m.updateMatrixWorld(true); m.bind(new T.Skeleton([head, jaw]), m.matrixWorld); m.frustumCulled = false; }
  // the eyes are made in index.html (they glow a little in the dark, so they stay outside the light)
  B.armL.rotation.z = B.armR.rotation.z = 0;
  let grown = false;
  return { root, bones: B, jaw, body,
    // grow(ms) works on its skin for about that long and says if it is done; grow() finishes it there and then
    grow(ms) { const end = performance.now() + (ms || Infinity); while (!grown && performance.now() < end) grown = grower.next().done; return grown; },
    headMesh: headM, jawMesh: jawM, skin, face, EY,
    // its outline in the pose it is in now, black but for a faint grin: for the thing you glimpse down a corridor
    ghost() { root.updateMatrixWorld(true); const g = new T.BufferGeometry(), pos = [], ix = [], col = [], v = new T.Vector3(), inv = root.matrixWorld.clone().invert(); root.traverse((m) => { if (!m.isMesh || m.material !== skin) return; const b = pos.length / 3, n = m.geometry.attributes.position.count; if (m.isSkinnedMesh) m.skeleton.update(); for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); pos.push(v.x, v.y, v.z); if (Math.abs(m.geometry.attributes.aM.getX(i) - 0.24) < 1e-4) col.push(0.29, 0.27, 0.21); else col.push(0, 0, 0); } for (const i of m.geometry.index.array) ix.push(i + b); }); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g; } };
};
function carry(g, M) { const v = new T.Vector3(), R = new T.Matrix4().extractRotation(M); for (let i = 0; i < g.pos.length; i += 3) { v.set(g.pos[i], g.pos[i + 1], g.pos[i + 2]).applyMatrix4(M); g.pos[i] = v.x; g.pos[i + 1] = v.y; g.pos[i + 2] = v.z; v.set(g.nrm[i], g.nrm[i + 1], g.nrm[i + 2]).applyMatrix4(R); g.nrm[i] = v.x; g.nrm[i + 1] = v.y; g.nrm[i + 2] = v.z; } }
BE.flesh = {
  none: () => { // stands in until the real skin is grown
    const g = new T.BufferGeometry(); for (const [n, k] of [['position', 3], ['skinIndex', 4], ['skinWeight', 4]]) g.setAttribute(n, new T.Float32BufferAttribute(new Float32Array(3 * k), k)); return g; },
  limb, lump, ready, join, steps: flesh, flesh(P, u, o) { const g = flesh(P, u, o); let r; do r = g.next(); while (!r.done); return r.value; } };
})();
