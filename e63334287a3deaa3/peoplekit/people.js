/*
 * peoplekit/people.js: photo-real people for the site's realistic 3D games (window.RealPeople).
 *
 *   <script src="/lib/three/r187/three.min.js"></script> <script src="../modelkit.js"></script>
 *   <script src="../peoplekit/people.js"></script>
 *   await RealPeople.load({ bodies: ['kit'], heads: [...], small: phone })     the files (and the loader, if the page lacks it)
 *   const rig = RealPeople.human({ ...the same options as MK.human })          falls back to nothing: ask RealPeople.ready first
 *
 * The people are Longspur's: bodies and heads cut from Microsoft Rocketbox avatars (MIT, see CREDITS.md) by
 * longspur/tools/people, on one skeleton, so any head goes on any body. Here they take the place of the shared model maker's
 * MK.human in a game that already poses those: human() reads the same options and gives back the same rig (g, root, B, mesh,
 * H, J, hipY, thigh, shin, cur, hand(), dispose()), so MK.pose, MK.stride and MK.reach move it, a kit painted with MK.kit
 * goes on its shirt and shorts, and extra(add, J) hangs helmets, flags and shoes on its joints.
 *
 * A person is ONE draw call (plus one for the extras): body, throat, head and hair are one mesh of one material that looks in
 * the body's picture or the head's. The mesh is shared by everyone with that body and head. It has three sizes, picked by
 * rig.level (0 close, 1, 2 far) just before each draw; shadows use the smallest and leave out the hair and the head's neck.
 * How it works, how to add a body, and what must not break: _docs/site/peoplekit.md.
 */
(function () {
'use strict';
const T = window.THREE, MK = window.MK || { clamp: (v, a, b) => Math.min(b, Math.max(a, v)), rgb: (c) => (T ? new T.Color(c).convertSRGBToLinear().toArray() : null), linear: true };      // (rgb: for a game that does not load modelkit.js)
if (!T || window.RealPeople || parseInt(T.REVISION, 10) < 152) return;
const RP = window.RealPeople = { ready: false, body: {}, head: {} }, VERSION = '8', TAU = Math.PI * 2, { clamp } = MK;
const HERE = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : '../peoplekit/', SHARED = HERE + '../longspur/assets/people/';

// ---------- the cast ----------
// The bodies here, each with where a kit picture goes on it (metres and picture places, as modelled): `box` the shirt [how much it is squashed
// front to back, its middle front to back, bottom, top], `box2` the shorts [each leg's middle across and front to back, bottom, top], `top`
// the collar's ring [u, v, radius] and how far down the arm a sleeve ends. `vest`: sleeveless, its arm holes marked for the trim. `builds`:
// o.build's arm, leg and shoulder change it too. `hem`: the shorts are drawn down that far and let out that much. The rest are Longspur's (its people.js says what each one's two dyes colour).
const OWN = {
  kit: { box: [1.35, 0.005, 0.965, 1.565], box2: [0.092, 0.0, 0.59, 1.0], top: [0.4998, 0.4775, 0.046, 0.178] },      // a footballer
  hoops: { box: [1.35, 0.005, 0.9, 1.55], box2: [0.092, 0.0, 0.66, 0.975], top: [0.4998, 0.4736, 0.0545, 0.178], vest: true, builds: true, hem: [0.075, 0.014] },      // a basketball player
  soldier: {},      // a combat uniform, with no kit picture (WWII: Frontline cuts it to its own figure: ironveil/js/real.js)
  golf: {},     // a golfer: a buttoned short-sleeved shirt, long trousers, white shoes. No kit picture: two dyes (Golf Tour paints the rest)
  swim: {}      // a bare swimmer in trunks, with no kit picture (Dark Splash paints its own suits on him: hush-pools/real.js)
};
// The heads: whose hair looks like which of MK.human's styles, and `b` how much beard (0-1). own: in this folder, else in Longspur's.
// shine: how much its hair shines; fuzz: how far its short hair stands off the scalp (metres; 0: hair of its own is modelled); pale: hair as light as the skin
const HEADS = RP.heads = {
  fair: { own: 1, s: ['buzz', 'fade', 'short'], b: 0 }, stubble: { own: 1, s: ['short', 'buzz'], b: 0.5 }, crop: { own: 1, s: ['short', 'fade'], b: 0.1 }, blond: { own: 1, pale: 1, s: ['short', 'side', 'flat'], b: 0 },
  buzz: { own: 1, fuzz: 0.003, s: ['buzz', 'fade'], b: 0 }, fringe: { own: 1, fuzz: 0, s: ['side', 'long', 'bun'], b: 0 }, sleek: { own: 1, fuzz: 0, s: ['side', 'flat', 'short'], b: 0 }, short: { own: 1, s: ['short', 'fade'], b: 0 }, goatee: { own: 1, s: ['short', 'fade', 'side'], b: 0.8 },
  quiff: { own: 1, s: ['side', 'flat', 'short'], b: 0.2 }, waves: { own: 1, shine: 0.6, fuzz: 0, s: ['long', 'bun', 'side', 'pony'], b: 0 }, locs: { own: 1, shine: 0.35, fuzz: 0, s: ['locs', 'long', 'bun'], b: 0.3 }, afro: { own: 1, shine: 0.12, fuzz: 0, s: ['afro', 'flat'], b: 0.6 },
  wool: { own: 1, fuzz: 0, s: ['short', 'fade'], b: 0.3 }, rolled: { own: 1, fuzz: 0, s: ['short', 'side'], b: 0 }, h_curly: { own: 1, s: ['buzz', 'fade', 'short', 'bald', 'flat'], b: 0.1 }, suit: { own: 1, s: ['buzz', 'fade', 'short', 'bald'], b: 0.1 }, h_dark: { own: 1, fuzz: 0, s: ['side', 'long'], b: 0.4 }, vest: { own: 1, fuzz: 0, s: ['bald'], b: 0 }, shirt: { own: 1, s: ['short', 'side'], b: 0 }
};
// women's heads, for a game that asks for one by name (Starving Trials): pick() leaves them out
const WOMEN = { coatf: 1, knit: 1, sheriff: 1, leatherf: 1 };

// ---------- loading ----------
const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('could not load ' + src)); document.head.appendChild(s); });
function template(g) {
  const t = { geo: {} }; let sk = null;
  g.scene.traverse((o) => {
    if (o.userData && o.userData.part) t.info = o.userData;
    if (!o.isSkinnedMesh) return;
    t.geo[String(o.userData.name || o.name).replace(/_\d+$/, '')] = o.geometry; sk = sk || o.skeleton;
    if (o.material.map && !t.map) t.map = o.material.map; if (o.material.normalMap && !t.nrm) t.nrm = o.material.normalMap;
  });
  const bones = sk.bones; t.joints = bones.map((b) => ({ name: b.name, up: bones.indexOf(b.parent), p: b.position.clone(), q: b.quaternion.clone() })); t.ibm = sk.boneInverses.map((m) => m.clone());
  // where every joint is with the figure standing at rest (arms hanging), and what takes a point of the modelled figure (arms out) there
  t.rest = []; t.A = []; t.at = {}; t.made = {};
  t.joints.forEach((j, i) => { const m = new T.Matrix4().compose(j.p, j.q, new T.Vector3(1, 1, 1)); if (j.up >= 0) m.premultiply(t.rest[j.up]); t.rest.push(m); t.A.push(m.clone().multiply(t.ibm[i])); t.at[j.name] = new T.Vector3().setFromMatrixPosition(m); t.made[j.name] = new T.Vector3().setFromMatrixPosition(t.ibm[i].clone().invert()); });
  t.map.anisotropy = 8; if (t.nrm) t.nrm.anisotropy = 4;
  return t;
}
// The heads' pictures are pulled about so the face has more of them (tools/sculpt.py, warp()). Longspur's bodies know nothing of that, so the skin in their collars is
// looked up in the new place here: across and down, where each of AT is now
const AT = [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5, 0.6, 0.65, 0.7, 0.8, 0.9, 1], ACROSS = [0, 0.0197, 0.0395, 0.0592, 0.0802, 0.1102, 0.1566, 0.2038, 0.2641, 0.3421, 0.5, 0.6579, 0.7359, 0.7962, 0.8898, 0.9507, 1], DOWN = [0, 0.0268, 0.0536, 0.0806, 0.116, 0.1725, 0.2536, 0.3349, 0.4162, 0.4976, 0.6498, 0.7244, 0.7589, 0.7933, 0.8622, 0.9311, 1];
function pull(t) {
  const uv = t.geo.Collar && t.geo.Collar.attributes.uv, to = (v, k) => { let i = 1; while (i < AT.length - 1 && v > AT[i]) i++; return k[i - 1] + (k[i] - k[i - 1]) * clamp((v - AT[i - 1]) / (AT[i] - AT[i - 1]), 0, 1); };
  if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, to(uv.getX(i), ACROSS), to(uv.getY(i), DOWN)); return t;
}
const asked = {};
const file = (url) => new Promise((ok, no) => { const l = new T.GLTFLoader(); l.setMeshoptDecoder(window.MeshoptDecoder); l.load(url + '?v=' + VERSION, ok, undefined, () => no(new Error('could not load ' + url))); });
const headFile = (k, half) => ((HEADS[k] && HEADS[k].own) || WOMEN[k] || EXTRA[k] ? HERE + 'assets/' : SHARED) + 'h_' + k + (half ? '_s' : '') + '.glb';
// The full-size pictures of a head that was loaded with the half-size ones. The two files hold the very same shape, so only the pictures are
// kept, once for everybody who wears it
const sharp = {}, sharpOf = (k) => sharp[k] || (sharp[k] = file(headFile(k, false)).then((g) => { const t = template(g); for (const n in t.geo) t.geo[n].dispose(); return { map: t.map, nrm: t.nrm }; }), sharp[k].catch(() => { delete sharp[k]; }), sharp[k]);
// Heads a game asks for by name. They are in no list, so RP.pick never deals them and a load without `heads` does not fetch them
const EXTRA = { bunf: 1 };
// { bodies, heads: names (heads left out: all of them), small: half-size pictures for everything, or 'heads' for the heads only (rig.sharpen() then fetches one man's full-size face) }. Can be called again for more
RP.load = function (o) {
  o = o || {}; const lite = o.small === true, bodies = o.bodies || ['kit'], heads = o.heads || Object.keys(HEADS), jobs = [];
  const tools = RP.tools || (RP.tools = (T.GLTFLoader ? Promise.resolve() : script('/lib/three/r187/three-addons.min.js')).then(() => (window.MeshoptDecoder ? null : script(HERE + '../motionkit/meshopt_decoder.js'))).then(() => window.MeshoptDecoder.ready));
  const get = (k, into, url, far, half) => { if (into[k]) return; const id = url; jobs.push(asked[id] || (asked[id] = tools.then(() => file(url)).then((g) => { into[k] = far ? pull(template(g)) : template(g); into[k].half = !!half; }))); asked[id].catch(() => { delete asked[id]; }); };
  for (const k of bodies) get(k, RP.body, (OWN[k] ? HERE + 'assets/' : SHARED) + 'b_' + k + (lite ? '_s' : '') + '.glb', !OWN[k]);
  const half = o.small === 'heads'; for (const k of heads) get(k, RP.head, headFile(k, lite || half), false, half); // (half: a computer, so a Locker may ask for the full-size face)
  return Promise.all(jobs).then(() => { RP.ready = true; return RP; });
};

// ---------- one mesh from a body and a head ----------
// Its triangles, for each size: [everything but the hair][the hair]. `aPart`: 0 the body, 1 the head's skin, 2 hair. Fingers are not
// jointed unless asked for (o.fingers): they keep the relaxed curl they were modelled with and follow the hand.
const joined = {};
// long trousers (o.trousers) are the shorts drawn in. A loose leg of the shorts goes down past where the thigh begins, turns in at the hem and
// comes back up to join the thigh in a ring. All of that fold is put on the ring, and the cloth above it goes to the thigh's thickness, so
// it runs into the leg (which is painted the same) with no edge
function tighten(P, N, M, S, W, g) {
  const n = g.attributes.position.count, cloth = (i) => M[i * 4 + 3] > 190, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const leg = (i) => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], d = 0.912 - y, cx = Math.sign(x) * (0.088 + d * 0.053), cz = d * 0.04; return { i, x, y, z, cx, cz, r: Math.hypot(x - cx, z - cz) || 0.001, a: Math.atan2(x - cx, z - cz) }; };
  const near = [], ring = []; for (let i = 0; i < n; i++) if (P[i * 3 + 1] > 0.55 && P[i * 3 + 1] < 0.9 && Math.abs(P[i * 3]) < 0.3) near.push(leg(i));
  for (const q of near) if (!cloth(q.i) && q.y > 0.6 && near.some((c) => cloth(c.i) && Math.abs(c.x - q.x) + Math.abs(c.y - q.y) + Math.abs(c.z - q.z) < 0.002)) ring.push(q);
  for (const q of ring) { N[q.i * 4] = (q.x - q.cx) / q.r * 125; N[q.i * 4 + 1] = -18; N[q.i * 4 + 2] = (q.z - q.cz) / q.r * 125; }      // (its light was the fold's: facing down)
  if (!ring.length) return; const turn = (p, q) => Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q)));
  for (const q of near) { if (!cloth(q.i)) continue; const L = ring.filter((k) => k.x * q.x > 0).sort((u, v) => turn(u.a, q.a) - turn(v.a, q.a)), k = L[0]; if (!k) continue; const m = L.find((v) => turn(v.a, k.a) > 0.05) || k, i = q.i;
    if (q.y < k.y + 0.012) { for (let c = 0; c < 3; c++) { P[i * 3 + c] = P[k.i * 3 + c]; N[i * 4 + c] = N[k.i * 4 + c]; } for (let c = 0; c < 4; c++) { S[i * 4 + c] = S[k.i * 4 + c]; W[i * 4 + c] = W[k.i * 4 + c]; } continue; }
    const u = turn(k.a, q.a), v = turn(m.a, q.a), want = (k.r * v + m.r * u) / (u + v || 1) + 0.001 + (q.y - k.y) * 0.17, R = q.r + (want - q.r) * ease(0.9, 0.76, q.y); P[i * 3] = q.cx + (q.x - q.cx) / q.r * R; P[i * 3 + 2] = q.cz + (q.z - q.cz) / q.r * R; }
}

// the scalp of a short-haired head, to be drawn again a few times a little further out (see the shader: each shell keeps only the strands that are that tall). Only close up. verts: the head's own vertices it uses; tris: into that list
const SHELLS = 6;
function shells(hk, h, base, P, M) {
  const none = { n: 0, layers: 0, verts: [], tris: [] }; if (((HEADS[hk] || {}).fuzz === 0)) return none;
  const ix = h.geo.Head.index, uv = h.geo.Head.attributes.uv, eye = h.info.ball ? h.info.ball[0] : null, map = new Map(), verts = [], tris = []; if (!eye) return none; const up = P[base * 3 + 1] - h.geo.Head.attributes.position.getY(0) + eye[1];
  const ok = (i) => { const q = (i + base) * 3, y = P[q + 1] - up, z = P[q + 2]; return (M[(i + base) * 4] < 150 || y > 0.075) && M[(i + base) * 4 + 2] < 100 && uv.getY(i) < 0.690 && (y > 0.045 || z < 0.055 && y > -0.05); };
  for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); if (!ok(a) || !ok(b) || !ok(c)) continue; for (const i of [a, b, c]) { if (!map.has(i)) { map.set(i, verts.length); verts.push(i + base); } tris.push(map.get(i)); } }
  return { n: verts.length * SHELLS, layers: verts.length ? SHELLS : 0, verts, tris };
}

// The head is cut off at the neck, and another man's collar does not fit that cut: behind, one could look in between. So the edge of the cut is run
// on down inside the collar, for each size of the head. add(i, y): a new corner under corner i of the head, y further down -> its number
function skirt(h, floor, y, add) {
  return ['Head', 'LOD1', 'LOD2'].map((name) => {
    const g = h.geo[name], ix = g && g.index, A = h.geo.Head.attributes.position, edges = new Map(), out = [], low = new Map(); if (!ix) return out; const key = (i) => Math.round(A.getX(i) * 4000) + ',' + Math.round(A.getY(i) * 4000) + ',' + Math.round(A.getZ(i) * 4000), under = (i) => { if (!low.has(i)) low.set(i, add(i)); return low.get(i); };
    for (let t = 0; t < ix.count; t += 3) for (let k = 0; k < 3; k++) { const a = ix.getX(t + k), b = ix.getX(t + (k + 1) % 3); if (y(a) > floor || y(b) > floor) continue; const ka = key(a), kb = key(b), q = ka < kb ? ka + '|' + kb : kb + '|' + ka; if (ka === kb) continue; edges.set(q, edges.has(q) ? null : [a, b]); }
    for (const e of edges.values()) if (e) out.push(e[1], e[0], under(e[0]), e[1], under(e[0]), under(e[1])); return out; });
}

// the avatars' shoes are not all one height, so a head is moved up or down until its joint is where this body has it, and its neck meets the body's
const rise = (b, h) => b.made.head.y - h.made.head.y;
function join(bk, hk, fingers, tight) {
  const key = bk + '+' + hk + (fingers ? '+f' : '') + (tight ? '+t' : ''); if (joined[key]) return joined[key];
  const b = RP.body[bk], h = RP.head[hk], keep = [], to = b.joints.map((j) => { const f = /^[timrp][123]([LR])$/.exec(j.name); return f && !fingers ? 'ha' + f[1] : j.name; });
  b.joints.forEach((j, i) => { if (to[i] === j.name) keep.push(i); }); const slot = to.map((n) => keep.findIndex((i) => b.joints[i].name === n));
  const parts = [[b.geo.Body, 0, 1], [b.geo.Collar, 1, h.info.uS || 1], [h.geo.Head, 1, 1], [h.geo.Hair, 2, 1]].filter((p) => p[0]), all = parts.reduce((s, p) => s + p[0].attributes.position.count, 0); let n = all;
  let P = new Float32Array(n * 3), N = new Int8Array(n * 4), U = new Uint16Array(n * 2), M = new Uint8Array(n * 4), K = new Uint8Array(n * 4), S = new Uint8Array(n * 4), W = new Uint8Array(n * 4), F = h.geo.Head.attributes._move0 ? [0, 1, 2, 3].map(() => new Int8Array(n * 4)) : null; let v = 0; const base = new Map(), lift = rise(b, h);
  for (const [g, part, us] of parts) {
    const A = g.attributes, c = A.position.count; base.set(g, v);
    for (let i = 0; i < c; i++, v++) {
      P[v * 3] = A.position.getX(i); P[v * 3 + 1] = A.position.getY(i) + (g === h.geo.Head || g === h.geo.Hair ? lift : 0); P[v * 3 + 2] = A.position.getZ(i); N[v * 4] = A.normal.getX(i) * 127; N[v * 4 + 1] = A.normal.getY(i) * 127; N[v * 4 + 2] = A.normal.getZ(i) * 127;
      U[v * 2] = A.uv.getX(i) * us * 65535; U[v * 2 + 1] = A.uv.getY(i) * 65535; K[v * 4] = part * 100;
      if (F && g === h.geo.Head) for (let k = 0; k < 4; k++) for (let q = 0; q < 4; q++) F[k][v * 4 + q] = Math.round(A['_move' + k].getComponent(i, q) * 127);
      for (let q = 0; q < 4; q++) { M[v * 4 + q] = A._mat.getComponent(i, q) * 255 + 0.5; S[v * 4 + q] = slot[A.skinIndex.getComponent(i, q)]; W[v * 4 + q] = A.skinWeight.getComponent(i, q) * 255 + 0.5; }
    }
  }
  if (tight) tighten(P, N, M, S, W, b.geo.Body);
  const hems = [], hb = base.get(h.geo.Head), neckY = (h.info.neckY || 1.54) + lift, hem = skirt(h, neckY + 0.045, (i) => P[(i + hb) * 3 + 1], (i) => hems.push(i + hb) - 1 + n), n0 = n;
  // the body's bit of neck is lit as the head's own neck is where the two lie together: it takes the slant of the head's skin next to it, or one saw where one ended and the other began
  if (b.geo.Collar) { const c0 = base.get(b.geo.Collar), c = b.geo.Collar.attributes.position.count, near = []; for (let i = hb, e = hb + h.geo.Head.attributes.position.count; i < e; i++) if (P[i * 3 + 1] < neckY + 0.1 && M[i * 4 + 2] < 100) near.push(i);
    for (let i = c0; i < c0 + c; i++) { let s = 0, x = 0, y = 0, z = 0; for (const k of near) { const d = (P[k * 3] - P[i * 3]) ** 2 + (P[k * 3 + 1] - P[i * 3 + 1]) ** 2 + (P[k * 3 + 2] - P[i * 3 + 2]) ** 2; if (d > 0.0009) continue; const w = Math.exp(-d / 0.00005); s += w; x += N[k * 4] * w; y += N[k * 4 + 1] * w; z += N[k * 4 + 2] * w; }
      if (s < 0.004) continue; const t = Math.min(1, s * 8), l = Math.hypot(x, y, z) || 1, v = [x / l * 127, y / l * 127, z / l * 127], r = [0, 1, 2].map((k) => N[i * 4 + k] * (1 - t) + v[k] * t), m = Math.hypot(...r) || 1; for (let k = 0; k < 3; k++) N[i * 4 + k] = r[k] / m * 127; } }
  // two necks lie in the same place there and would show through each other in patches: the head's goes a hair's breadth inside the body's
  { const c = h.geo.Head.attributes.position.count, ny = (h.info.neckY || 1.54) + lift; for (let i = hb; i < hb + c; i++) { const k = 1 - clamp((P[i * 3 + 1] - ny - 0.006) / 0.02, 0, 1); if (k > 0) for (const a of [0, 2]) P[i * 3 + a] -= N[i * 4 + a] / 127 * 0.0028 * k; } }
  if (hems.length) { const more = (A, k) => { const q = new A.constructor((n0 + hems.length) * k); q.set(A); hems.forEach((i, w) => { for (let c = 0; c < k; c++) q[(n0 + w) * k + c] = A[i * k + c]; }); return q; }; P = more(P, 3); N = more(N, 4); U = more(U, 2); M = more(M, 4); K = more(K, 4); S = more(S, 4); W = more(W, 4); if (F) F = F.map((a) => more(a, 4)); hems.forEach((i, w) => { P[(n0 + w) * 3 + 1] -= 0.045; if (N[i * 4 + 2] > 0) P[(n0 + w) * 3 + 2] -= N[i * 4 + 2] / 127 * 0.02; M[(n0 + w) * 4 + 1] = 255; }); n += hems.length; }
  const fur = shells(hk, h, base.get(h.geo.Head), P, M), far = (A, k) => { const q = new A.constructor((n + fur.n) * k); q.set(A); for (let l = 0, w = n; l < fur.layers; l++) for (const i of fur.verts) { for (let c = 0; c < k; c++) q[w * k + c] = A[i * k + c]; w++; } return q; };
  if (fur.n) { P = far(P, 3); N = far(N, 4); U = far(U, 2); M = far(M, 4); K = far(K, 4); S = far(S, 4); W = far(W, 4); if (F) F = F.map((a) => far(a, 4)); for (let l = 0, w = n; l < fur.layers; l++) for (let i = 0; i < fur.verts.length; i++, w++) { K[w * 4] = 170; K[w * 4 + 1] = Math.round((l + 1) / fur.layers * 255); } }
  const I = [], ranges = [], put = (g, own) => { if (!g) return; const o = base.get(own || g), ix = g.index; for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + o); };
  for (let l = 0; l < 3; l++) { const s = I.length; put(l ? b.geo['LOD' + l] : b.geo.Body, b.geo.Body); put(b.geo.Collar); put(l ? h.geo['LOD' + l] : h.geo.Head, h.geo.Head); const e = I.length; for (const i of hem[l]) I.push(i >= n0 ? i : i + hb); put(h.geo.Hair); if (!l) for (let k = 0; k < fur.layers; k++) for (const i of fur.tris) I.push(n + k * fur.verts.length + i); ranges.push([s, I.length - s, e - s]); }
  { // what casts his shadow: the smallest size, without the hair and the head's own neck: the two necks lie so close that they threw jagged shadows on each other
    const s = I.length, L = h.geo.LOD2 || h.geo.Head, ix = L.index, ny = neckY + 0.018; put(b.geo.LOD2 || b.geo.Body, b.geo.Body); for (let t = 0; t < ix.count; t += 3) { const q = [0, 1, 2].map((k) => ix.getX(t + k) + hb); if (q.some((i) => P[i * 3 + 1] > ny)) I.push(...q); } ranges.push([s, I.length - s, I.length - s]); }
  const g = new T.BufferGeometry(), at = (nm, a, k, z) => g.setAttribute(nm, new T.BufferAttribute(a, k, z));
  at('position', P, 3); at('normal', N, 4, true); at('uv', U, 2, true); at('aMat', M, 4, true); at('aPart', K, 4); at('skinIndex', S, 4); at('skinWeight', W, 4, true); if (F) F.forEach((a, k) => at('aMv' + k, a, 4, true)); g.setIndex(new T.BufferAttribute(n + fur.n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 2);
  return (joined[key] = { g, ranges, keep });
}

// The person's mesh with what the game hangs on him (e, already taken back to where the modelled figure has it) joined to it, so that he
// stays one draw call with a helmet on (o.oneMesh). The geometry is his own, not shared.
function weld(J, e) {
  const a = J.g.attributes, n = a.position.count, E = e.attributes, m = E.position.count, g = new T.BufferGeometry(), col = E.color, srf = E.surf, uv = E.uv;
  const add = (name, k, Type, norm, fill) => { const old = a[name], A = new Type((n + m) * k); if (old) A.set(old.array); for (let i = 0; i < m; i++) for (let c = 0; c < k; c++) A[(n + i) * k + c] = fill(i, c); g.setAttribute(name, new T.BufferAttribute(A, k, norm)); };
  const unit = (v, top) => Math.round(clamp(v, 0, 1) * top);
  add('position', 3, Float32Array, false, (i, c) => E.position.getComponent(i, c)); add('normal', 4, Int8Array, true, (i, c) => (c < 3 ? E.normal.getComponent(i, c) * 127 : 0));
  add('uv', 2, Uint16Array, true, (i, c) => unit(uv ? uv.getComponent(i, c) : c ? 0.02 : 0.5, 65535)); add('aMat', 4, Uint8Array, true, () => 0); add('aPart', 4, Uint8Array, false, (i, c) => (c ? 0 : 250));
  add('skinIndex', 4, Uint8Array, false, (i, c) => E.skinIndex.getComponent(i, c)); add('skinWeight', 4, Uint8Array, true, (i, c) => unit(E.skinWeight.getComponent(i, c), 255));
  for (let k = 0; k < 4; k++) if (a['aMv' + k]) add('aMv' + k, 4, Int8Array, true, () => 0);
  add('aTint', 3, Uint16Array, true, (i, c) => unit(col ? col.getComponent(i, c) : 1, 65535)); add('aSurf', 3, Uint8Array, true, (i, c) => unit((srf ? srf.getComponent(i, c) : c ? 0 : 0.8) * (c === 2 ? 0.5 : 1), 255));
  const old = J.g.index.array, own = e.index.array, I = [], ranges = [];
  for (const [start, count, bare] of J.ranges) { const at = I.length; for (let i = start; i < start + bare; i++) I.push(old[i]); for (let i = 0; i < own.length; i++) I.push(own[i] + n); const skin = I.length - at; for (let i = start + bare; i < start + count; i++) I.push(old[i]); ranges.push([at, I.length - at, skin]); }
  g.setIndex(new T.BufferAttribute(n + m > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.boundingSphere = J.g.boundingSphere; e.dispose();
  return { g, ranges };
}

// ---------- the face: what moves, and how skin, eyes and hair take light ----------
// Shared with the games that draw these people with their own material (RP.face). A photograph on a head that never moves is what makes a
// person look like a waxwork, so: the lids blink and rest a little way down over the eye, the eyes look about, the mouth and brow move, skin lets
// light through and has pores, an eye is drawn (iris, wet front, the shade of the lid) instead of photographed, and hair shines along its strands.
// Vertex: aMv0-3 are the head file's _MOVE0-3 (blink, jaw, smile, brow; `effort` in the fourth numbers). uMvK: how many metres 1 is, for each.
// uFace: how far blink, jaw, smile and brow are on. uGaze: where the eyes look (radians, to his left and up), effort, and how far the face shows at all.
RP.face = {
  vpars: 'attribute vec4 aMv0, aMv1, aMv2, aMv3; uniform vec4 uMvK, uFace, uGaze; uniform float uMvE; uniform vec3 uBallL, uBallR; varying vec3 vBall, vLook; varying float vLidOn;\n',
  // (a lid goes down in a straight line, which would cut through the ball of the eye: half way it is pushed out over it)
  vmain: `
 { vec3 fd = aMv0.xyz * uMvK.x * uFace.x + aMv1.xyz * uMvK.y * uFace.y + aMv2.xyz * uMvK.z * uFace.z + aMv3.xyz * uMvK.w * uFace.w + vec3(aMv0.w, aMv1.w, aMv2.w) * uMvE * uGaze.z;
   fd.z += length(aMv0.xyz) * uFace.x * (1.0 - uFace.x * 0.6) * 0.0042; transformed += fd; vLidOn = length(aMv0.xyz) * uFace.x; }
 vBall = (position - (position.x > 0.0 ? uBallL : uBallR)) * 50.0; if (aMat.z > 0.5) transformed -= vBall * 0.02 * 0.16 * smoothstep(0.3, 0.9, uFace.x);      // (and the ball gives way a little under it)
`,
  // (which way the head is turned, for the front of the eye)
  vend: ' vLook = mat3(modelViewMatrix) * mat3(bindMatrixInverse) * mat3(boneMatX) * mat3(bindMatrix) * vec3(sin(uGaze.x) * cos(uGaze.y), sin(uGaze.y), cos(uGaze.x) * cos(uGaze.y));',
  fpars: `
uniform mediump sampler2DArray uPore; float rpCloth = 0.0, rpThin = 0.0, rpFine = 0.0, rpOily = 0.0; vec3 rpSoft = vec3(0.0); uniform vec4 uFace, uGaze; uniform vec3 uIris; uniform float uGloss; varying vec3 vBall; float rpLid = 1.0, rpSky = 1.0; float rpCornea = 0.0; vec3 rpSun = vec3(0.0); varying vec3 vLook; varying float vLidOn; vec3 rpStrand = vec3(0.0, 1.0, 0.0); float rpShift = 0.0, rpGlint = 1.0;
float rpStrands(vec3 c) { float l = dot(c, vec3(0.333)); rpGlint = clamp(l * 9.0, 0.15, 1.6); return (l - 0.05) * 1.0; }
float rpHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float rpFib(float a, float r) { float x = a * 14.0, i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); float k = floor(r * 3.0); return mix(rpHash(vec2(mod(i, 88.0), k)), rpHash(vec2(mod(i + 1.0, 88.0), k)), f); }
// the eye, by where a point is on the ball (worked out from the front: far off the ball is only a few flat pieces): white, a dark ring, the iris with its spokes, the pupil, all in the shade of the lid above
vec3 rpEyeball() {
  vec2 fl = vBall.xy * min(1.0, 0.97 / max(length(vBall.xy), 0.001)); vec3 d = vec3(fl, sqrt(1.0 - dot(fl, fl))), g = normalize(vec3(sin(uGaze.x) * cos(uGaze.y), sin(uGaze.y), cos(uGaze.x) * cos(uGaze.y))); vec3 sx = normalize(vec3(g.z, 0.0, -g.x)), sy = cross(g, sx);
  vec2 q = vec2(dot(d, sx), dot(d, sy)); float R = 0.318, r = length(q) / R, aa = max(fwidth(r), 0.02); if (dot(d, g) < 0.0) r = 9.0;
  float an = atan(q.y, q.x) + 3.14159265; vec3 white = mix(vec3(0.42, 0.375, 0.33), vec3(0.36, 0.19, 0.15), smoothstep(0.28, 0.78, abs(d.x)) * 0.8); { float vn = rpFib(an * 0.7 + r * 0.25, 0.9); white *= mix(vec3(1.0), vec3(1.0, 0.8, 0.76), smoothstep(0.72, 0.95, vn) * smoothstep(1.1, 2.0, r) * 0.6); }
  rpCornea = (1.0 - smoothstep(0.85, 1.15, r)) * 1.5;
  vec3 ir = uIris * (0.62 + 0.75 * rpFib(an, 0.4) * (1.0 - 0.4 * r)) * (0.8 - 0.55 * q.y / R); ir = mix(ir, ir * vec3(1.25, 1.02, 0.72), (1.0 - smoothstep(0.42, 0.66, r)) * 0.6); ir *= 1.0 - 0.72 * smoothstep(0.74, 1.0, r);
  ir = mix(vec3(0.004), ir, smoothstep(0.36 - aa, 0.36 + aa, r)); vec3 c = mix(ir, white, smoothstep(0.96 - aa, 1.04 + aa, r));
  float top = mix(0.30, -0.24, uFace.x), y = d.y; rpLid = mix(0.46, 1.0, 1.0 - smoothstep(top - 0.34, top + 0.02, y)) * mix(0.58, 1.0, smoothstep(-0.38, -0.14, y)) * (1.0 - 0.45 * smoothstep(0.34, 0.8, abs(d.x)));
  return c * rpLid;
}
// inside the mouth: how far a point of the head is in it (up: metres above the neck's edge; across: how much of the picture's width the skin takes)
float rpMouth(vec2 uv, float up, float across) { return step(0.04, up) * step(0.724, uv.y) * step(uv.x, 0.166 * across); }
vec4 rpMicro(vec2 uv, float what) { return texture(uPore, vec3(uv, what)) * 2.0 - 1.0; }
vec3 rpPores(vec2 uv) { return rpMicro(uv, 0.0).xyz; }
// cloth close up: the threads (what: 1 knit, 2 twill, 3 rib) at a scale, over soft creases. Gives a tilt, how deep between the threads, how rough
vec4 rpWeave(vec2 uv, float what, float size, float crease) { vec4 t = rpMicro(uv * size, what), c = rpMicro(uv * 3.1, 4.0); return vec4(t.xy + c.xy * crease, t.z, t.w); }
// how oily a point of the face is, from where it is beside the eye (rel: metres out from the middle of the face, up and forward from the eye): forehead, nose and chin shine, cheeks and jaw don't
float rpOil(vec3 rel) { float fw = exp(-pow(rel.x / 0.042, 2.0) - pow((rel.y - 0.048) / 0.024, 2.0)), ns = exp(-pow(rel.x / 0.015, 2.0)) * smoothstep(-0.062, -0.045, rel.y) * smoothstep(0.012, -0.006, rel.y), ch = exp(-pow(rel.x / 0.016, 2.0) - pow((rel.y + 0.105) / 0.012, 2.0)), ck = exp(-pow((rel.x - 0.045) / 0.016, 2.0) - pow((rel.y + 0.022) / 0.013, 2.0)); return clamp(fw * 0.75 + ns + ch * 0.45 + ck * 0.4, 0.0, 1.0); }
// what the face is like there: how oily (lips count as smooth: tone is the skin beside its usual colour, and lips are redder), and how thin, for light to come through: the ears, and a little the sides of the nose
void rpFace(vec3 rel, vec3 tone, float skin) {
  rpOily = max(rpOil(rel), smoothstep(1.12, 1.4, tone.r / max(tone.g, 0.05)) * smoothstep(-0.045, -0.055, rel.y) * smoothstep(0.05, 0.03, rel.x) * 0.8);
  rpThin = max(smoothstep(0.070, 0.080, rel.x) * smoothstep(0.45, 0.75, dot(tone, vec3(0.333))) * smoothstep(-0.05, -0.03, rel.y) * smoothstep(0.022, 0.008, rel.y) * smoothstep(-0.06, -0.08, rel.z) * skin, 0.35 * exp(-pow((rel.x - 0.013) / 0.007, 2.0) - pow((rel.y + 0.042) / 0.010, 2.0)) * smoothstep(-0.005, 0.01, rel.z));
}
`,
  // light on skin goes a little past the edge of the shadow, red furthest; its shine is two layers, a broad dull one and a tight oily one. Hair: two bands across the strands
  direct: `
void RE_Direct_RP(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  rpSun += directLight.color; vec3 sky = mix(vec3(1.0), vec3(pow(rpSky, 0.8), rpSky, rpSky), 0.6); float nl = dot(geometryNormal, directLight.direction); vec3 hv = normalize(directLight.direction + geometryViewDir);
  if (rpHair > 0.02) {
    float th1 = dot(normalize(rpStrand + geometryNormal * (rpShift - 0.10)), hv), th2 = dot(normalize(rpStrand + geometryNormal * (rpShift + 0.16)), hv), fr = smoothstep(-0.25, 0.4, nl) * rpHair * uGloss * rpGlint;
    float s1 = pow(max(1.0 - th1 * th1, 0.0), 60.0), s2 = pow(max(1.0 - th2 * th2, 0.0), 11.0); reflectedLight.directSpecular += min(directLight.color, vec3(3.5)) * fr * (s1 * 0.016 + s2 * (material.diffuseColor * 0.2 + 0.002));
    if (rpHair > 0.9) { reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * material.diffuseColor * clamp((nl + 0.35) / 1.35, 0.0, 1.0); return; }
  }
  float dull = 1.0 - rpHair;
  if (rpCloth > 0.02 && rpSkin < 0.02) {      // cloth: no gloss, only a faint broad one, and the light that catches in its loose fibres when it comes from the side
    float n1 = saturate(nl), nv = saturate(dot(geometryNormal, geometryViewDir)), nh = saturate(dot(geometryNormal, hv)), vh = saturate(dot(geometryViewDir, hv)), a = pow2(material.roughness), th = clamp((nl + 0.12) / 1.12, 0.0, 1.0);
    reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * material.diffuseColor * mix(n1, th, 0.6) * (1.0 - 0.10 * rpCloth);
    reflectedLight.directSpecular += n1 * directLight.color * ((0.03 + 0.2 * pow(1.0 - vh, 5.0)) * D_GGX(a, nh) * V_GGX_SmithCorrelated(a, n1, nv) * (1.0 - 0.6 * rpCloth) + (material.diffuseColor * 0.75 + 0.02) * rpCloth * 0.6366 * (1.0 - nh * nh) / (4.0 * (n1 + nv - n1 * nv) + 0.02)); return;
  }
  if (rpSkin < 0.02) { vec3 sp = reflectedLight.directSpecular; RE_Direct_Physical(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); reflectedLight.directSpecular = mix(sp, reflectedLight.directSpecular, dull); return; }
  // light that goes in: it comes out again a little way off, red the furthest. So red hardly sees the pores and folds (it is lit by the smooth shape), blue sees them all, and each goes its own way past the edge of the shade
  vec3 sn = dot(rpSoft, rpSoft) > 0.5 ? rpSoft : geometryNormal, dl = vec3(dot(normalize(mix(sn, geometryNormal, 0.5)), directLight.direction), dot(normalize(mix(sn, geometryNormal, 0.75)), directLight.direction), nl);
  vec3 w = vec3(0.34, 0.18, 0.12) * rpSkin * (1.0 + 0.7 * rpThin), df = clamp((dl + w) / (1.0 + w), 0.0, 1.0);
  // and where he is thin, ears most, a light behind him shows through, red
  if (rpThin > 0.02) reflectedLight.directDiffuse += rpThin * directLight.color * RECIPROCAL_PI * vec3(0.42, 0.075, 0.03) * (0.25 + 0.75 * pow(saturate(dot(geometryViewDir, -normalize(directLight.direction + sn * 0.35))), 2.0)) * saturate(0.3 - dl.r); reflectedLight.directDiffuse += sky * (df * df * (3.0 - 2.0 * df) * 0.5 * directLight.color * RECIPROCAL_PI * material.diffuseColor + df * 0.5 * directLight.color * RECIPROCAL_PI * material.diffuseColor);
  float n1 = saturate(nl), nv = saturate(dot(geometryNormal, geometryViewDir)), nh = saturate(dot(geometryNormal, hv)), vh = saturate(dot(geometryViewDir, hv)), a1 = pow2(material.roughness), a2 = pow2(material.roughness * 0.62), F = 0.028 + 0.972 * pow(1.0 - vh, 5.0);
  reflectedLight.directSpecular += n1 * directLight.color * F * (D_GGX(a1, nh) * V_GGX_SmithCorrelated(a1, n1, nv) * 0.8 + D_GGX(a2, nh) * V_GGX_SmithCorrelated(a2, n1, nv) * 0.2) * (1.0 - 0.45 * rpCav) * dull * sky.g;
}
#undef RE_Direct
#define RE_Direct RE_Direct_RP
`,
  // the wet front of an eye: the sky in it, and a glint of the sun or the lamp even where the brow shades it. An eye with no glint looks dead
  wet: `
 if (rpEye > 0.5) {
  reflectedLight.directSpecular *= rpLid; reflectedLight.indirectSpecular *= rpLid * rpLid; vec3 rv = reflect(-geometryViewDir, normal), up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), gc = vec3(0.0), gd = up; float hi = dot(rv, up), sky = smoothstep(0.22, 0.42, hi) * (1.0 - smoothstep(0.62, 0.86, hi));
#if NUM_DIR_LIGHTS > 0
  gc = min(directionalLights[0].color, vec3(3.0)); gd = directionalLights[0].direction;
#endif
  gd = normalize(gd + geometryViewDir * 0.9 + up * 0.25); float k = 0.35 + 0.65 * rpLid;      // (the lamp is taken a little nearer to the eye's front than it is, so it shows from most sides)
  reflectedLight.indirectSpecular += (irradiance + gc * 0.16) * RECIPROCAL_PI * sky * 0.30 * k + (gc * 0.5 + irradiance * 0.4) * smoothstep(0.94, 0.98, dot(rv, gd)) * k * 0.9;
 }
`
};
// What things are made of close up: five small pictures that repeat, made here once for everybody (one array, so a shader spends one texture on them). Each is a tilt
// (r, g), how deep (b) and how rough (alpha; 0.5 in the middle). 0 skin (pores and the fine creases between them; oil lies unevenly), 1 a jersey's knit, 2 twill, 3 ribbed knit, 4 soft creases
let microTex = null, strandTex = null; const SKIN = 0, KNIT = 1, TWILL = 2, RIB = 3, CREASE = 4;
RP.face.pores = function () {
  if (microTex) return microTex; const n = 256, out = new Uint8Array(n * n * 4 * 5); let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, w = (v) => ((v % n) + n) % n, TAU = Math.PI * 2;
  const blank = () => new Float32Array(n * n), dot = (h, cx, cy, r, k) => { const m = Math.ceil(r * 2.5); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) h[(w(cy + y) | 0) * n + (w(cx + x) | 0)] += k * Math.exp(-(x * x + y * y) / (r * r)); };
  const layer = (l, h, tilt, deep, rough) => { const at = (x, y) => h[w(y) * n + w(x)]; let mean = 0; for (const v of h) mean += v / h.length; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = ((l * n + y) * n + x) * 4; out[i] = 128 + clamp((at(x - 1, y) - at(x + 1, y)) * tilt, -120, 120); out[i + 1] = 128 + clamp((at(x, y - 1) - at(x, y + 1)) * tilt, -120, 120); out[i + 2] = 128 + clamp((mean - at(x, y)) * deep, -120, 120); out[i + 3] = 128 + clamp(rough(y * n + x) * 120, -120, 120); } };
  const skin = blank(), oil = blank(); for (let i = 0; i < 1500; i++) dot(skin, R() * n, R() * n, 1.6 + R() * 1.7, -0.5 - R() * 0.7); for (let i = 0; i < 700; i++) dot(skin, R() * n, R() * n, 4 + R() * 6, (R() - 0.5) * 0.7);
  for (let i = 0; i < 260; i++) dot(oil, R() * n, R() * n, 7 + R() * 12, (R() - 0.5) * 0.9); for (let i = 0; i < 2600; i++) dot(oil, R() * n, R() * n, 1.4 + R() * 1.6, (R() - 0.5) * 0.9);
  layer(SKIN, skin, 90, 80, (i) => oil[i] * 0.5 - skin[i] * 0.25);
  // a jersey: columns of little Vs, each side of a V a loop of yarn leaning in, one tucked under the next. 16 columns and 20 rows
  const knit = blank(), loose = new Float32Array(16 * 20).map(() => 0.85 + R() * 0.3), W = n / 16, H = n / 20;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = Math.floor(x / W), u = x / W - c, side = u < 0.5 ? -1 : 1, s = Math.abs(u - 0.5) * 2, v = y / H + s * 0.85, row = Math.floor(v), f = v - row, across = Math.sin(Math.PI * clamp(s * 1.08, 0, 1)), along = Math.sin(Math.PI * Math.min(1, f * 1.05)); knit[y * n + x] = Math.pow(Math.max(0, across), 0.6) * Math.pow(Math.max(0, along), 0.6) * loose[c * 20 + ((row % 20) + 20) % 20] + (side > 0 ? 0.02 : 0); }
  layer(KNIT, knit, 95, 110, (i) => 0.45 - knit[i] * 0.6);
  // twill: two threads over, two under, each row one along, which draws the slanted lines of drill and denim. 32 threads each way
  const twill = blank(), th = n / 32, fat = new Float32Array(64).map(() => 0.88 + R() * 0.24);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = Math.floor(x / th), j = Math.floor(y / th), fu = x / th - i, fv = y / th - j, over = ((i + j) % 4 + 4) % 4 < 2, t = over ? Math.sin(Math.PI * fu) * fat[i] : Math.sin(Math.PI * fv) * 0.8 * fat[32 + j], end = over ? (((i + j) % 4) + fv) / 2 : (((i + j) % 4) - 2 + fu) / 2; twill[y * n + x] = Math.pow(Math.max(0, t), 0.7) * (0.55 + 0.45 * Math.sin(Math.PI * clamp(end, 0, 1))); }
  layer(TWILL, twill, 80, 110, (i) => 0.35 - twill[i] * 0.55);
  const rib = blank(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = 0.5 + 0.5 * Math.cos(x / n * TAU * 12); rib[y * n + x] = Math.pow(c, 0.7) * (0.86 + 0.14 * Math.abs(Math.sin(y / n * Math.PI * 24 + Math.abs(c - 0.5) * 2))); }
  layer(RIB, rib, 80, 90, (i) => 0.3 - rib[i] * 0.5);
  // creases: long soft ridges lying mostly one way, as cloth falls
  const fold = blank(); for (let i = 0; i < 46; i++) { const cx = R() * n, cy = R() * n, a = (R() - 0.5) * 1.9 + (R() < 0.25 ? 1.2 : 0), L = 26 + R() * 50, r = 3.5 + R() * 7, k = (R() < 0.6 ? 1 : -1) * (0.35 + R() * 0.65), bend = (R() - 0.5) * 0.02, m = Math.ceil(L * 1.4), ca = Math.cos(a), sa = Math.sin(a), near = r * r * 6; for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const s = x * ca + y * sa, t = -x * sa + y * ca + bend * s * s; if (t * t > near) continue; const g = Math.exp(-(t * t) / (r * r) - Math.pow(s / L, 4) * 2); if (g > 0.004) fold[(w(cy + y) | 0) * n + (w(cx + x) | 0)] += k * g; } }
  layer(CREASE, fold, 300, 60, (i) => -fold[i] * 0.2);
  microTex = new T.DataArrayTexture(out, n, n, 5); microTex.wrapS = microTex.wrapT = T.RepeatWrapping; microTex.magFilter = T.LinearFilter; microTex.minFilter = T.LinearMipmapLinearFilter; microTex.generateMipmaps = true; microTex.anisotropy = 8; microTex.needsUpdate = true; return microTex;
};
// hair cut across: r how tall each strand stands, g where it is thicker and thinner
RP.face.strands = function () {
  if (strandTex) return strandTex; const n = 256, d = new Uint8Array(n * n * 4); let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, h = new Float32Array(n * n), b = new Float32Array(n * n);
  const put = (A, cx, cy, r, k) => { const m = Math.ceil(r * 2); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const i = ((cy + y + n) % n | 0) * n + ((cx + x + n) % n | 0); A[i] = Math.max(A[i], k * Math.exp(-(x * x + y * y) / (r * r))); } };
  for (let i = 0; i < 5200; i++) put(h, R() * n, R() * n, 1.25 + R() * 0.7, 0.35 + R() * 0.65); for (let i = 0; i < 420; i++) put(b, R() * n, R() * n, 8 + R() * 9, 0.3 + R() * 0.7);
  for (let i = 0; i < n * n; i++) { d[i * 4] = h[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 3] = 255; } strandTex = new T.DataTexture(d, n, n); strandTex.wrapS = strandTex.wrapT = T.RepeatWrapping; strandTex.magFilter = T.LinearFilter; strandTex.minFilter = T.LinearMipmapLinearFilter; strandTex.generateMipmaps = true; strandTex.needsUpdate = true; return strandTex;
};
// the uniforms the pieces above need, for one person with this head (RP.head[...])
RP.face.uniforms = function (head, lift, shine) {
  const i = head.info, m = i.moves || { blink: 0, jaw: 0, smile: 0, brow: 0, effort: 0 }, b = i.ball || [[0.032, 1.69, 0.094], [-0.032, 1.69, 0.094]], ir = MK.rgb ? new T.Color((i.iris || [70, 62, 52])[0] / 255, (i.iris || [70, 62, 52])[1] / 255, (i.iris || [70, 62, 52])[2] / 255).convertSRGBToLinear() : null, v = (x) => ({ value: x });
  return { uMvK: v(new T.Vector4(m.blink, m.jaw, m.smile, m.brow)), uMvE: v(m.effort), uFace: v(new T.Vector4(0.2, 0, 0.05, 0)), uGaze: v(new T.Vector4(0, 0, 0, 1)), uBallL: v(new T.Vector3(b[0][0], b[0][1] + (lift || 0), b[0][2])), uBallR: v(new T.Vector3(b[1][0], b[1][1] + (lift || 0), b[1][2])), uGloss: v(shine == null ? 1 : shine), uIris: v(new T.Vector3(ir.r, ir.g, ir.b)), uPore: v(RP.face.pores()) };
};
// What a face does by itself. life(uniforms, seed) -> { tick(seconds, speed, head), look(point or nothing), mood({ smile, brow, jaw, effort } or nothing) }.
// speed: how fast he is going (m/s): someone running flat out narrows his eyes and breathes through his mouth. head: the head's joint, for look().
// the four attributes the vertex piece reads, from a head's own file
RP.face.moves = (geo) => { const o = {}, A = geo.attributes, n = A.position.count; for (let k = 0; k < 4; k++) { const a = new Int8Array(n * 4), m = A['_move' + k]; if (m) for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) a[i * 4 + q] = Math.round(m.getComponent(i, q) * 127); o['aMv' + k] = new T.BufferAttribute(a, 4, true); } return o; };
RP.face.life = function (u, seed) {
  let s = Math.floor(Math.abs(seed || 1) * 7919) % 2147483646 + 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) R();
  const rest = { lid: 0.17 + R() * 0.1, smile: R() * 0.22 - 0.02, brow: R() * 0.3 - 0.18, jaw: R() * 0.03 }, P = new T.Vector3(), M = new T.Matrix4(); let t0 = null, blinkAt = 0.5 + R() * 4, blinkFrom = -9, fixAt = 0, gx = 0, gy = 0, tx = 0, ty = 0, eff = 0, br = R() * 6, spot = null, md = null; const m = { smile: 0, brow: 0, jaw: 0 };
  return {
    look(p) { spot = p || null; }, mood(q) { md = q || null; },
    tick(t, speed, head) {
      if (t0 == null) { t0 = t; blinkAt += t; fixAt = t; } const dt = clamp(t - t0, 0, 0.1); t0 = t;
      const want = md && md.effort != null ? md.effort : clamp(((speed || 0) - 2.5) / 4.5, 0, 1); eff += (want - eff) * (1 - Math.exp(-dt * (want > eff ? 1.6 : 0.5))); br += dt * (1.7 + eff * 4.2);
      if (t > fixAt) { const wide = 1 - eff * 0.7, ox = tx; tx = (R() + R() - 1) * 0.3 * wide; ty = ((R() + R() - 1) * 0.12 - 0.03) * wide; fixAt = t + 0.5 + R() * R() * 3.2; if (Math.abs(tx - ox) > 0.2 && R() < 0.5) blinkAt = t; }
      let ax = tx, ay = ty; if (spot && head) { P.copy(spot).applyMatrix4(M.copy(head.matrixWorld).invert()); P.y -= 0.09; const d = Math.hypot(P.x, P.z) || 1; if (P.z > 0) { ax = clamp(Math.atan2(P.x, P.z), -0.5, 0.5) + tx * 0.12; ay = clamp(Math.atan2(P.y, d), -0.3, 0.3) + ty * 0.12; } }
      const k = 1 - Math.exp(-dt * 38); gx += (ax - gx) * k; gy += (ay - gy) * k;
      if (t > blinkAt) { blinkFrom = t; blinkAt = t + 1.6 + R() * 4.6; if (R() < 0.12) blinkAt = t + 0.32; } const b = t - blinkFrom, shut = b < 0.07 ? b / 0.07 : b < 0.11 ? 1 : b < 0.27 ? 1 - (b - 0.11) / 0.16 : 0;
      const e = 1 - Math.exp(-dt * 7); for (const n in m) m[n] += (((md && md[n]) || 0) - m[n]) * e; const open = clamp(rest.lid - gy * 0.9 + eff * 0.04 - m.brow * 0.08 + m.smile * 0.1, 0.02, 0.6), inn = 0.5 + 0.5 * Math.sin(br);
      u.uFace.value.set(open + (1 - open) * shut * shut * (3 - 2 * shut), rest.jaw + m.jaw + eff * (0.16 + 0.12 * inn), rest.smile * (1 - eff) + m.smile, rest.brow * (1 - eff) + m.brow + gy * 0.4); u.uGaze.value.set(gx, gy, eff * 0.75, 1);
    }
  };
};

// ---------- how a person is shaded ----------
// The pictures: colour.rgb cloth and skin, colour.a the cloth that takes the first dye (on `kit`: that takes the kit picture); normal.rg
// the surface's tilt, normal.b its gloss, normal.a the second dye (on `kit`: a half for socks, full for boots). On hair colour.a is how
// solid it is. Dyed cloth is bleached to one pale gray (0.617 in linear light). aMat: x skin, y skin drawn in one plain colour, z eyeball, w which garment.
// The material's own `map` is the game's kit picture; it is looked up by where a point is on the figure (vRest), not by the mesh's uv.
const PRE = `
uniform sampler2D uBodyC, uBodyN, uHeadC, uHeadN; uniform vec3 uSkinB, uSkinH, uFlat, uA, uB2, uSleeve, uCuff, uTrim, uSock, uSockT, uShoe, uSole, uGlove, uBandL, uBandR, uLegL, uLegR;
uniform vec4 uOn, uOn2, uSh, uEl, uHand, uBox, uBox2, uTop, uHB, uHBy, uCrew; uniform vec3 uArm, uShoeT; uniform float uVest; varying vec4 vMat; varying float vPart; varying vec3 vRest;
uniform vec4 uTrou, uBelt, uArmL, uArmR; uniform vec3 uStripe; varying vec3 vTint, vSurf; float rpGlow = 0.0, rpMetal = 0.0;
uniform float uNeck, uAcross, uPale, uSculpt; varying float vLayer; uniform sampler2D uStrand; vec3 rpN = vec3(0.5, 0.5, 0.1); float rpCav = 0.0, rpSeam = 0.0, rpSkin = 0.0, rpRough = 0.8, rpEye = 0.0, rpHair = 0.0, rpWv = 0.0, rpFlat = 1.0; vec2 rpKit = vec2(0.5, 0.02);
float rpLit(vec3 c) { return clamp(dot(c, vec3(0.3333)) / 0.617, 0.0, 1.6); }`;
const MAP = `
 vec2 rpUv = vMapUv, rdx = dFdx(vMapUv), rdy = dFdy(vMapUv); vec4 rc, rn;
 if (vPart < 50.0) { rc = textureGrad(uBodyC, vMapUv, rdx, rdy); rn = textureGrad(uBodyN, vMapUv, rdx, rdy); } else { rc = textureGrad(uHeadC, vMapUv, rdx, rdy); rn = textureGrad(uHeadN, vMapUv, rdx, rdy); }
 if (vPart > 230.0) {      // what the game hangs on him, in one mesh with him (o.oneMesh): its own colour on the game's picture, and its own shine and glow
  vec4 tx = textureGrad(map, vMapUv, rdx, rdy); diffuseColor = vec4(tx.rgb * vTint, tx.a); rpRough = vSurf.x; rpMetal = vSurf.y; rpGlow = vSurf.z * 2.0; rpN.b = 1.0; rpKit = vMapUv;
 }
 else if (vPart > 150.0 && vPart < 190.0) {      // short hair: thin shells of it over the scalp, each a cut through the strands, so its edge is hair and not a smooth helmet
  vec2 hu = vMapUv * vec2(1.0 / uAcross, 1.0); float st = texture2D(uStrand, hu * 15.0 + vLayer * vec2(0.05, 0.11)).r, cl = texture2D(uStrand, hu * 2.3 + 0.3).g; if (st * (0.72 + 0.5 * cl) < 0.12 + vLayer * 0.72) discard;
  float sk = 1.0 - smoothstep(0.38, 0.62, dot(rc.rgb, vec3(0.333)) / dot(uFlat, vec3(0.333)) * (0.8 + 0.4 * uPale)); if (uPale < 0.5 && sk < 0.35) discard; if (vMat.x > 0.45) discard;
  rpHair = 1.0; rpRough = 0.75; diffuseColor.rgb = (rc.rgb * 1.2 + 0.006) * mix(0.55, 1.25, vLayer); rpShift = rpStrands(rc.rgb) + (st - 0.5) * 0.25;
 }
 else if (vPart > 150.0) { if (rc.a < 0.4) discard; rpHair = 1.0; rpRough = 0.72; diffuseColor.rgb = rc.rgb * 1.5 + 0.014; rpShift = rpStrands(rc.rgb); }
 else {
  if (vPart > 50.0 && uSculpt > 0.5) rpSky = mix(rc.a, 1.0, max(vMat.y, vMat.z));      // how much sky this point of the head sees (a sculpted head's picture says; Longspur's own heads have nothing there)
  rn.xyz = mix(rn.xyz, vec3(0.5, 0.5, 0.1), vMat.y); rc.rgb = mix(rc.rgb, uFlat, vMat.y); rpN = rn.xyz; rpEye = vMat.z; rpSkin = vMat.x;
  vec3 col = rc.rgb * mix(vec3(1.0), vPart < 50.0 ? uSkinB : uSkinH, vMat.x);
  if (vMat.z > 0.5) { col = rpEyeball(); rpN = vec3(0.5, 0.5, 1.0); }
  else if (vPart > 50.0 && vPart < 150.0 && rpMouth(vMapUv, vRest.y - uNeck, uAcross) > 0.5) { col *= 0.28 + 0.4 * uFace.y; rpSkin = 0.0; }      // inside the mouth it is dark
  else if (vPart > 50.0 || vMat.x > 0.02) {
   // where the head meets the body: two people's necks, so both sides run into one plain skin colour, with their own fine detail kept
   rpSeam = (1.0 - smoothstep(0.035, 0.085, vRest.y - uNeck)) * step(abs(vRest.x), 0.14) * mix(vMat.x, 1.0, (1.0 - smoothstep(0.004, 0.03, vRest.y - uNeck)) * smoothstep(-0.03, 0.0, vRest.z)); if (rpSeam > 0.0) { vec3 soft = textureLod(uHeadC, vMapUv, 5.0).rgb; col = mix(col, uFlat * uSkinH * mix(clamp(rc.rgb / max(soft, vec3(0.02)), 0.93, 1.06), vec3(1.0), vMat.y), vPart > 50.0 ? rpSeam : 0.0); rpN.xy = mix(rpN.xy, vec2(0.5), rpSeam); rpSky = mix(rpSky, 1.0, rpSeam); }
   if (vPart > 50.0 && vPart < 150.0) { float ld = smoothstep(0.12, 0.45, vLidOn); col = mix(col, uFlat * uSkinH * vec3(1.16, 1.06, 1.03), ld * 0.95); rpSky = mix(rpSky, 0.9, ld); rpN.xy = mix(rpN.xy, vec2(0.5), ld); }      // (a lid that is down shows skin that was folded away, and the picture has only the crease)
   vec4 po = rpMicro(vMapUv * (vPart > 50.0 ? 18.0 : 24.0), 0.0); rpFine = po.w; rpCav = max(po.z, 0.0) * vMat.x; rpN.xy += po.xy * 0.17 * vMat.x; col *= 1.0 - 0.13 * po.z * vMat.x;
   if (vPart > 50.0 && vPart < 150.0) { float hr = smoothstep(0.0, 0.05, vRest.y - uNeck - 0.09) * (1.0 - smoothstep(0.30, 0.62, dot(rc.rgb, vec3(0.333)) / dot(uFlat, vec3(0.333)))) * (1.0 - vMat.x * 0.6); rpHair = hr * 0.85; rpShift = rpStrands(rc.rgb); rpSkin *= 1.0 - 0.85 * hr; }
  }
#ifdef STANDARD
  if (vPart > 50.0 && vPart < 150.0) {      // where the face is oily, where it is thin (the ears, the sides of the nose), and lips, which are smoother
   rpFace(vec3(abs(vRest.x), vBall.yz * 0.02), rc.rgb / max(uFlat, vec3(0.02)), rpSkin);
  }
#endif
  if (vPart < 50.0) {
#ifdef RP_KIT
   vec3 p = vRest, gx = dFdx(vRest), gy = dFdy(vRest); float sd = p.x < 0.0 ? -1.0 : 1.0, chest = smoothstep(1.10, 1.17, p.y) * smoothstep(1.46, 1.40, p.y) * smoothstep(-0.02, 0.03, p.z) * smoothstep(0.24, 0.2, abs(p.x)), shade = mix(rpLit(rc.rgb), 1.0, chest * 0.9);
   float boot = smoothstep(0.62, 0.86, rn.a), sock = smoothstep(0.1, 0.24, rn.a) * (1.0 - boot), kit = smoothstep(0.1, 0.35, rc.a) * (1.0 - sock - boot), shorts = step(0.75, vMat.w), sleeve = step(0.25, vMat.w) * (1.0 - shorts);
   vec3 q = vec3(abs(p.x), p.yz), ua = q - uSh.xyz, fa = q - uEl.xyz; float ut = dot(ua, normalize(uEl.xyz - uSh.xyz)), ft = dot(fa, normalize(uHand.xyz - uEl.xyz)) / length(uHand.xyz - uEl.xyz), arm = step(0.0, ut) * step(0.85, p.y) * (1.0 - kit);
   if (kit > 0.0) {
    // the shirt: round the body like a label on a bottle, the front in the middle of the right half. The shorts: the same round each leg
    vec2 c = shorts > 0.5 ? vec2(uBox2.x * sd, uBox2.y) : vec2(0.0, uBox.y), r = shorts > 0.5 ? vec2(1.0) : vec2(1.0, uBox.x), w = (p.xz - c) * r; float len = max(dot(w, w), 1e-5), a = atan(w.x, w.y) / 6.2831853;
    vec2 da = vec2(w.y * gx.x - w.x * gx.z * r.y, w.y * gy.x - w.x * gy.z * r.y) / len / 6.2831853; vec4 y = shorts > 0.5 ? vec4(uBox2.zw, 0.08, 0.40) : vec4(uBox.zw, 0.5, 1.0);
    float u = fract(0.75 + a), k = (y.w - y.z) / (y.y - y.x); if (shorts > 0.5) { u = sd > 0.0 ? u * 0.5 : 0.5 + 0.5 * fract(u + 0.5); da *= 0.5; } rpKit = vec2(u, clamp(y.z + (p.y - y.x) * k, y.z + 0.003, y.w - 0.003));
    vec4 tx = textureGrad(map, rpKit, vec2(da.x, gx.y * k), vec2(da.y, gy.y * k)); vec3 cl = tx.rgb; float al = tx.a;
    float ring = shorts > 0.5 ? 0.0 : 1.0 - smoothstep(0.96, 1.04, length((rpUv - uTop.xy) / vec2(uTop.z, uTop.z * 0.94))); if (uVest > 0.5 && shorts < 0.5) ring = max(ring, 1.0 - smoothstep(0.72, 0.88, rc.a)); cl = mix(cl, uTrim, ring * uOn2.z);
    float cuff = smoothstep(uTop.w - 0.0015, uTop.w + 0.0015, ut); if (sleeve > 0.5) { cl = mix(uSleeve, uCuff, cuff * uOn2.w); al = 1.0; rpKit = vec2(0.5, 0.02); }
    col = mix(col, cl * shade, kit); diffuseColor.a = mix(1.0, al, kit * (1.0 - ring)); rpRough = 0.82; if (al < 1.0 && ring < 0.5) rpKit.y = max(rpKit.y, 0.06);
   }
   if (uTrou.x > 0.5 && p.y < 0.995 && abs(p.x) < 0.3 && sock + boot < 0.5) {      // long tight trousers instead of shorts and bare knees: the shirt tucked in, a belt, a stripe down the outside
    float shd = kit > 0.5 ? shade : mix(1.0, clamp(dot(rc.rgb, vec3(0.333)) / dot(uFlat, vec3(0.333)), 0.6, 1.25), 0.35), down = 0.912 - p.y; vec3 tc = p.x > 0.0 ? uLegL : uLegR;
    if (uTrou.y > 0.5 && abs(p.x) - 0.088 - down * 0.053 > 0.032 && abs(p.z - down * 0.04) < 0.018 && p.y < 0.955 && p.y > 0.3) { tc = uStripe; rpGlow = uTrou.z; }
    if (uBelt.w > 0.5 && p.y > 0.973) tc = uBelt.rgb;
    col = mix(tc * shd, col, sock + boot); diffuseColor.a = 1.0; rpKit = vec2(0.5, 0.02); rpRough = 0.62; rpSkin = 0.0; rpN.xy = mix(rpN.xy, vec2(0.5), 1.0 - kit);
   }
   float st = smoothstep(uBox2.z - 0.185, uBox2.z - 0.182, p.y) * (1.0 - smoothstep(uBox2.z - 0.155, uBox2.z - 0.152, p.y));
   col = mix(col, mix(uSock, uSockT, st * uOn.w) * shade, sock); col = mix(col, mix(uShoe, uSole, 1.0 - smoothstep(0.034, 0.04, p.y)) * shade, boot); if (boot > 0.5) { if (uOn.z > 0.5) discard; rpRough = 0.5; }
   // skin that is covered: long sleeves, gloves, wristbands, tights. The cloth takes the shape of the arm, so all it needs is the light and shade of the skin's picture
   float sl = clamp(dot(rc.rgb, vec3(0.333)) / dot(uFlat, vec3(0.333)), 0.6, 1.25), bare = vMat.x > 0.02 || kit + sock + boot < 0.5 ? 1.0 - clamp(kit + sock + boot, 0.0, 1.0) : 0.0; sl = mix(1.0, sl, 0.35);
   float wr = smoothstep(0.93, 0.945, ft) * arm * bare, fr = arm * bare * (1.0 - wr); vec3 cv = col; float cvd = 0.0;
   if (uOn.x > 0.5 && fr > 0.5 && (p.x > 0.0 ? uArm.x : uArm.y) > 0.5 && ut > uArm.z) { cv = mix(uSleeve, uCuff, smoothstep(0.86, 0.865, ft) * uOn2.w) * sl; cvd = 1.0; }
   vec4 bd = p.x > 0.0 ? vec4(uBandL, uOn2.x) : vec4(uBandR, uOn2.y); if (bd.w > 0.5 && fr > 0.5) { float t = smoothstep(0.70, 0.71, ft) * (1.0 - smoothstep(0.90, 0.91, ft)); cv = mix(cv, bd.rgb * sl, t); cvd = max(cvd, t); }
   vec4 am = p.x > 0.0 ? uArmL : uArmR; if (am.w > 0.5 && fr > 0.5) { cv = am.rgb * sl; cvd = 1.0; }      // a sleeve on one arm or both, in its own colour
   if (uOn.y > 0.5 && wr > 0.5) { cv = uGlove * sl; cvd = 1.0; }
   float leg = bare * step(p.y, 0.85) * step(0.2, p.y); vec4 lg = p.x > 0.0 ? vec4(uLegL, uSh.w) : vec4(uLegR, uEl.w); if (lg.w > 0.5 && leg > 0.5 && uTrou.x < 0.5) { cv = lg.rgb * sl; cvd = 1.0; }
   // a body with ankle socks only (the basketball player): the rest of a taller sock is painted up the shin, and a high-top up round the ankle
   if (uCrew.x > 0.0 && bare > 0.5 && p.y < uCrew.x) { cv = mix(uSock, uSockT, step(uCrew.x - 0.034, p.y) * step(p.y, uCrew.x - 0.014) * uOn.w) * sl; cvd = 1.0; }
   if (uCrew.y > 0.0) { if (uOn.z < 0.5 && boot < 0.5 && kit < 0.5 && p.y < uCrew.y) { cv = (p.y > uCrew.y - 0.012 ? uShoeT : uShoe) * sl; cvd = 1.0; } if (boot > 0.5 && rc.r > rc.g * 1.7 + 0.03) cv = uShoeT * shade; }
   rpCloth = max(cvd, clamp(kit + sock + (uTrou.x > 0.5 && p.y < 0.995 && abs(p.x) < 0.3 ? 1.0 : 0.0), 0.0, 1.0)) * (1.0 - boot); rpWv = sock > 0.5 || (uCrew.x > 0.0 && p.y < uCrew.x && kit < 0.5) ? 3.0 : 1.0; rpFlat = 0.6 - 0.6 * chest;      // cloth hangs over the chest, it isn't painted on: the body's own bumps go
   col = cv; rpSkin *= 1.0 - max(cvd, clamp(kit + sock + boot, 0.0, 1.0)); rpN.xy = mix(rpN.xy, vec2(0.5), cvd * 0.5);
#else
   col *= mix(vec3(1.0), uA, rc.a) * mix(vec3(1.0), uB2, rn.a * (1.0 - rc.a)); rpCloth = max(rc.a, rn.a) * step(0.09, vRest.y); rpWv = rn.a > rc.a ? 2.0 : 1.0;
#endif
#ifdef STANDARD
   if (rpCloth > 0.02) { vec4 wv = rpWeave(rpUv, rpWv, rpWv > 2.5 ? 26.0 : rpWv > 1.5 ? 40.0 : 44.0, 0.66) * rpCloth; rpN.xy = mix(vec2(0.5), rpN.xy, mix(1.0, rpFlat, rpCloth)) + wv.xy * 0.36; col *= 1.0 - 0.36 * wv.z; rpFine = wv.w; }
#else
   if (rpCloth > 0.02) col *= 1.0 - rpCloth * (0.52 * rpMicro(rpUv * 3.1, 4.0).y + 0.30 * rpMicro(rpUv * 44.0, rpWv).z);      // (a slow device, whose light doesn't see tilts: the folds and the weave as light and shade)
#endif
  }
  diffuseColor.rgb = col; rpRough = mix(mix(mix(rpRough, 0.5, rpN.b * 0.5), 0.9, rpCloth) + 0.10 * rpFine, mix(0.64, 0.50, rpN.b) + (vPart > 50.0 ? 0.03 : 0.05) - 0.17 * rpOily + 0.13 * rpFine, rpSkin); rpRough = clamp(rpRough, 0.24, 1.0); rpRough = mix(rpRough, 0.08, rpEye);
 }
 // a headband is painted on the head itself (skin and hair), a little higher at the front than the back
 if (uHB.w > 0.5 && vPart > 50.0) { float hy = vRest.y - (vRest.z - uHBy.z) * 0.12; if (hy > uHBy.x && hy < uHBy.y) { diffuseColor.rgb = uHB.rgb * (0.82 + 0.18 * smoothstep(uHBy.x, uHBy.x + 0.008, hy)); rpSkin = 0.0; rpRough = 0.85; rpN.xy = vec2(0.5); } }
#define vMapUv rpKit
`;
const NMAP = T.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = vec3( rpN.xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( max( 0.0, 1.0 - dot( mapN.xy, mapN.xy ) ) );');
if (NMAP === T.ShaderChunk.normal_fragment_maps) console.warn('peoplekit: the normal map patch found nothing to edit');
// more shape, for those who ask (a football player). Both work on the figure as it was modelled (arms out at a slant), by where a point is,
// so nothing comes apart. uGirth: metres more on the arms, the belly and the thighs. uPads: shoulder, thigh and knee pads under the cloth
const SHAPE = `
 if (uCapR.x > 0.0 && aPart.x > 50.0 && aPart.x < 230.0) {      // under a helmet: whatever of his head or hair would come through it is drawn in (the face is left alone)
  vec3 q = position - vec3(0.0, uCap.xy);
  if (q.y > -0.05 && (q.y > 0.025 || q.z < -0.02)) transformed -= q * (1.0 - 1.0 / max(1.0, length(q / uCapR)));
 }
 if (aPart.x < 50.0 && (uPads > 0.0 || any(notEqual(uGirth, vec3(0.0))))) {
  float x = abs(position.x), y = position.y, sx = sign(position.x);
  transformed += normal * (uGirth.x * smoothstep(0.23, 0.31, x) * (1.0 - smoothstep(0.48, 0.56, x)) * step(0.85, y)
   + uGirth.y * (1.0 - smoothstep(0.19, 0.26, x)) * smoothstep(0.88, 1.02, y) * (1.0 - smoothstep(1.2, 1.36, y))
   + uGirth.z * (1.0 - smoothstep(0.24, 0.3, x)) * smoothstep(0.42, 0.58, y) * (1.0 - smoothstep(0.84, 0.97, y)));
  float sh = smoothstep(1.27, 1.42, y) * (1.0 - smoothstep(0.26, 0.37, x));
  transformed.y += uPads * 0.052 * sh * smoothstep(0.06, 0.17, x) * smoothstep(1.34, 1.46, y) * (1.0 - smoothstep(1.52, 1.565, y));
  transformed.x += sx * uPads * 0.04 * sh * smoothstep(0.12, 0.22, x);
  transformed.z += clamp(position.z * 20.0, -1.0, 1.0) * uPads * 0.034 * sh * (1.0 - smoothstep(1.46, 1.53, y)) * (1.0 - smoothstep(0.2, 0.28, x));
  transformed.z += uPads * 0.011 * smoothstep(0.02, 0.06, position.z) * (smoothstep(0.6, 0.68, y) * (1.0 - smoothstep(0.76, 0.86, y)) + 0.7 * smoothstep(0.46, 0.5, y) * (1.0 - smoothstep(0.53, 0.58, y)));
 }`;
function material(o, body, head, u) {
  const low = !!o.low, kit = !!(OWN[u.bodyKey] || {}).box, p = { map: o.map || (kit ? plain(o.top, o.bottom) : blank()), side: T.DoubleSide, shadowSide: T.BackSide }; if (!low) { p.normalMap = body.nrm; p.metalness = 0; p.roughness = 1; }
  const m = low ? new T.MeshLambertMaterial(p) : new T.MeshStandardMaterial(p), rim = low ? 0 : o.rim || 0, rc = MK.rgb(o.rimColor || '#cfe2ff').map((v) => v.toFixed(4)).join(','); if (kit) m.defines = Object.assign(m.defines || {}, { RP_KIT: '' }); m.userData.u = u.uni;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u.uni);
    s.vertexShader = RP.face.vpars + 'attribute vec3 aTint, aSurf; uniform vec2 uCap; uniform vec3 uCapR, uGirth; uniform vec4 uTrou; uniform float uPads; varying vec3 vTint, vSurf; attribute vec4 aMat; attribute vec4 aPart; uniform float uFat, uFuzz; varying float vLayer; uniform vec4 uLimb, uHem; varying vec4 vMat; varying float vPart; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTint = aTint; vSurf = aSurf; vMat = aMat; vPart = aPart.x; vLayer = aPart.y / 255.0; vRest = position; if (aPart.x > 150.0 && aPart.x < 190.0) transformed += normalize(normal + vec3(0.0, 0.12, 0.0)) * uFuzz * vLayer; if (aPart.x < 50.0) { float ax = abs(position.x), am = smoothstep(uLimb.z, uLimb.z + 0.07, ax) * step(0.9, position.y) * (1.0 - smoothstep(uLimb.w - 0.05, uLimb.w, ax)), lg = 1.0 - smoothstep(0.75, 0.95, position.y); transformed += normal * mix(mix(uFat, uLimb.y, lg), uLimb.x, am) * (1.0 - aMat.x * 0.4) * smoothstep(0.1, 0.4, position.y); if (uHem.x > 0.0 && ax < 0.3 && position.y > uHem.w && position.y < 0.98) { float y = position.y, d = y > uHem.z ? (0.98 - y) / (0.98 - uHem.z) : (y - uHem.w) / (uHem.z - uHem.w); transformed.y -= uHem.x * d; if (y > uHem.z - 0.004) transformed.xz += normal.xz * uHem.y * d; } }' + SHAPE + RP.face.vmain).replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + RP.face.vend);
    s.fragmentShader = PRE + (low ? RP.face.fpars : RP.face.fpars) + '\n' + s.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + RP.face.direct)
      .replace('#include <map_fragment>', MAP)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = rpRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = rpMetal;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if (rpHair > 0.9) normal = nonPerturbedNormal = normalize(vNormal);')      // hair is lit as one round head of it, whichever way a card faces
      .replace('#include <normal_fragment_maps>', 'rpSoft = normal; if (rpHair < 0.9) {\n' + NMAP + '\n}\n if (rpEye > 0.5) { vec3 lk = normalize(vLook); normal = normalize(normal + (normal - lk * dot(normal, lk)) * rpCornea); }\n if (rpHair > 0.02) { vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz + vec3(0.0, 0.0, 0.25)); rpStrand = normalize(up - normal * dot(up, normal) + 0.001); }')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = mix(0.3, 1.0, max(max(rpSkin, rpEye), rpN.b)); if (rpHair > 0.3) { material.specularColor *= 0.35; material.specularColorBlended *= 0.35; material.specularF90 = 0.12; }')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + RP.face.wet)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= vec3(pow(rpSky, 0.85), rpSky, rpSky); reflectedLight.indirectSpecular *= rpSky * rpSky;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * rpGlow;' + (rim ? '\n { float rf = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0); totalEmissiveRadiance += (diffuseColor.rgb * 0.7 + 0.12 * (1.0 - rpHair)) * vec3(' + rc + ') * (rf * rf * rf * ' + (rim * 0.6).toFixed(3) + ' * (0.35 + 0.65 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0))); }' : ''));
  };
  m.customProgramCacheKey = () => 'rp3:' + (low ? 'l' : 's') + rim + rc;
  return m;
}
// no kit picture: a shirt and shorts in one colour each (the picture's top half is the shirt)
const plains = {}; function plain(a, b) { const c = (a && a.c) || '#ffffff', d = (b && b.c) || '#ffffff', k = c + d; if (plains[k]) return plains[k]; const q = [d, c].map((x) => { const v = MK.rgb(x), c = new T.Color(v[0], v[1], v[2]); return MK.linear ? c.convertLinearToSRGB() : c; }), t = plains[k] = new T.DataTexture(new Uint8Array(q.flatMap((x) => [x.r * 255, x.g * 255, x.b * 255, 255])), 1, 2); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }
let white = null; function blank() { if (white) return white; white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; return white; }

// ---------- who gets which face ----------
const lab = (c) => { const l = Math.cbrt(0.4122 * c[0] + 0.5363 * c[1] + 0.0515 * c[2]), m = Math.cbrt(0.2119 * c[0] + 0.6807 * c[1] + 0.1074 * c[2]), s = Math.cbrt(0.0883 * c[0] + 0.2817 * c[1] + 0.63 * c[2]); return 0.2105 * l + 0.7936 * m - 0.0041 * s; };
const lin = (t) => { const c = new T.Color(t[0] / 255, t[1] / 255, t[2] / 255).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
// the loaded head nearest to a skin colour, a hair style and a beard; seed: which of those that are nearly as good; used: { name: how many
// already have it }, filled in here, so a team is not eleven twins
// For a game that puts one of these heads on a body of its own (skate/heads.js): the pieces a whole person is made with
RP.build = { material, shells, skirt };
RP.pick = function (skin, style, beard, seed, used) {
  const L = lab(MK.rgb(skin)), list = Object.keys(RP.head).filter((k) => HEADS[k]).map((k) => { const h = HEADS[k], i = h.s.indexOf(style); return [k, Math.abs(lab(lin(RP.head[k].info.tone)) - L) * 3.5 + (i < 0 ? 0.9 : i * 0.12) + Math.abs(h.b - (beard || 0)) * 0.35 + (used && used[k] || 0) * 0.7]; }).sort((a, b) => a[1] - b[1]);
  const near = list.filter((q) => q[1] < list[0][1] + 0.45); const f = near[Math.floor(Math.abs(seed || 0) * 7.13) % near.length][0]; if (used) used[f] = (used[f] || 0) + 1; return f;
};

// ---------- one person ----------
let faces = 0;
const v3 = (c) => { const q = MK.rgb(c || '#ffffff'); return new T.Vector3(q[0], q[1], q[2]); }, dye = (c) => v3(c).multiplyScalar(1 / 0.617), IDENT = new T.Matrix4(), M1 = new T.Matrix4(), M2 = new T.Matrix4(), V1 = new T.Vector3();
// Takes MK.human's options. Also: body, head (names; else picked), a and b (the two dyes of a body that is not `kit`), seed, fingers, ownShoes (the game brings its own shoes in extra());
// and on `kit`: trousers { stripe, belt, glow } (long trousers in the legs' colour), armSleeves [left, right] (a colour or nothing), oneMesh (extra() is joined into his own mesh: one draw call), pads (0-1.5), girth [arms, belly, thighs] in metres, helmet [up, forward, half width, half height, half depth] (the inside of a hard hat, as shares of his height, from the middle of his skull)
RP.human = function (o) {
  o = Object.assign({ h: 1.8, skin: '#c68a62' }, o); const bk = o.body || 'kit', hk = o.head || RP.pick(o.skin, (o.hair || {}).style || 'short', (o.face || {}).beard, o.seed), body = RP.body[bk], head = RP.head[hk], bi = body.info, hi = head.info, H = o.h, s = H / (bi.woman ? 1.72 : 1.8);
  const own = OWN[bk] || {}, build = o.build || {}, sleeves = o.sleeve && (o.sleeve[0] || o.sleeve[1]), J = join(bk, hk, o.fingers, !!o.trousers), top = o.top || {}, bot = o.bottom || {}, so = o.socks || {}, sh = o.shoes || {}, bands = o.bands || [], legs = o.legs || (bot.kind === 'tights' || bot.kind === 'pants' ? [bot.c, bot.c] : []), sk = MK.rgb(o.skin), bt = lin(bi.tone), ht = lin(hi.tone);
  // the skin: the head's own, taken most of the way to the colour asked for, and the hands and legs to match
  const tr = o.trousers, arms = o.armSleeves || [], four = (c, w) => { const v = v3(c); return new T.Vector4(v.x, v.y, v.z, w == null ? on(c) : w); };
  const tint = sk.map((c, i) => { const r = clamp(c / ht[i], 0.35, 1.5); return 1 + (r - 1) * 0.8; }), th = lin(hi.throat || hi.tone), at = body.made, val = (x) => ({ value: x }), on = (x) => (x ? 1 : 0);
  const uni = { uBodyC: val(body.map), uBodyN: val(body.nrm), uHeadC: val(head.map), uHeadN: val(head.nrm), uSkinH: val(new T.Vector3(...tint)), uSkinB: val(new T.Vector3(...tint.map((t, i) => t * ht[i] / bt[i]))), uFlat: val(new T.Vector3(...th)), uFat: val(((build.chest || 1) - 1) * 0.12),
    uA: val(dye(o.a)), uB2: val(dye(o.b)), uSleeve: val(v3(sleeves || top.sleeve || top.c)), uCuff: val(v3(top.cuff || top.c)), uTrim: val(v3(top.trim || top.c)), uSock: val(v3(so.c)), uSockT: val(v3(so.trim || so.c)), uShoe: val(v3(sh.c)), uSole: val(v3(sh.sole)), uGlove: val(v3(o.gloves)), uBandL: val(v3(bands[0])), uBandR: val(v3(bands[1])), uLegL: val(v3(legs[0])), uLegR: val(v3(legs[1])),
    uOn: val(new T.Vector4(on(top.kind === 'long' || sleeves), on(o.gloves), on(o.ownShoes), on(so.trim))), uOn2: val(new T.Vector4(on(bands[0]), on(bands[1]), on(top.trim), on(top.cuff))),
    uSh: val(new T.Vector4(at.shL.x, at.shL.y, at.shL.z, on(legs[0]))), uEl: val(new T.Vector4(at.elL.x, at.elL.y, at.elL.z, on(legs[1]))), uHand: val(new T.Vector4(at.haL.x, at.haL.y, at.haL.z, 0)),
    uArm: val(top.kind === 'long' ? new T.Vector3(1, 1, 0) : new T.Vector3(on(o.sleeve && o.sleeve[0]), on(o.sleeve && o.sleeve[1]), own.vest ? 0.1 : 0)),
    uLimb: val(new T.Vector4(...(own.builds ? [((build.arm || 1) - 1) * 0.06, ((build.leg || 1) - 1) * 0.08] : [((build.chest || 1) - 1) * 0.12, ((build.chest || 1) - 1) * 0.12]), at.shL.x + 0.02, at.haL.x)),
    uVest: val(on(own.vest)), uHem: val(new T.Vector4(own.hem ? own.hem[0] : 0, own.hem ? own.hem[1] : 0, own.box2 ? own.box2[2] : 0, at.knL.y + 0.02)), uShoeT: val(v3(sh.trim || sh.c)),
    uCrew: val(new T.Vector4(own.vest && so.c ? at.ftL.y + (at.knL.y - at.ftL.y) * (so.h == null ? 0.35 : so.h) : 0, own.vest && sh.high > 0.7 ? at.ftL.y + 0.075 : 0, 0, 0)),
    uHB: val(new T.Vector4(...MK.rgb((o.face || {}).band || '#000000'), on((o.face || {}).band))), uHBy: val(new T.Vector4(at.head.y + hi.skull.brow + 0.004, at.head.y + hi.skull.brow + 0.032, at.head.z, 0)),
    uBox: val(new T.Vector4(...(own.box || OWN.kit.box))), uBox2: val(new T.Vector4(...(own.box2 || OWN.kit.box2))), uTop: val(new T.Vector4(...(own.top || OWN.kit.top))),
    uTrou: val(new T.Vector4(on(tr), on(tr && tr.stripe), tr && tr.glow || 0, 0)), uStripe: val(v3(tr && tr.stripe)), uBelt: val(four(tr && tr.belt)), uArmL: val(four(arms[0])), uArmR: val(four(arms[1])), uPads: val(o.pads || 0), uCap: val(new T.Vector2(...(o.helmet ? [body.at.head.y + hi.eyes[1] - 0.008 + o.helmet[0] * 1.8, o.helmet[1] * 1.8] : [0, 0]))), uCapR: val(new T.Vector3(...(o.helmet ? o.helmet.slice(2).map((v) => v * 1.8) : [0, 0, 0]))), uGirth: val(new T.Vector3(...(o.girth || [0, 0, 0]))) };
  Object.assign(uni, RP.face.uniforms(head, rise(body, head), (HEADS[hk] || {}).shine)); uni.uNeck = val((hi.neckY || 1.54) + rise(body, head)); uni.uAcross = val(hi.uS || 1); uni.uStrand = val(RP.face.strands()); uni.uFuzz = val((HEADS[hk] || {}).fuzz == null ? 0.0055 : HEADS[hk].fuzz); uni.uPale = val((HEADS[hk] || {}).pale || 0); uni.uSculpt = val(hi.sculpt ? 1 : 0);
  const g = new T.Group(), root = new T.Group(), B = {}; g.add(root);
  const bones = J.keep.map((i) => { const j = body.joints[i], b = new T.Bone(); b.name = j.name; b.position.copy(j.p).multiplyScalar(s); b.quaternion.copy(j.q); B[j.name] = b; return b; });
  J.keep.forEach((i, k) => { const up = body.joints[i].up; (up < 0 ? root : B[body.joints[up].name]).add(bones[k]); });
  if (own.builds && build.shoulder) { B.shL.position.x *= build.shoulder; B.shR.position.x *= build.shoulder; }      // wider shoulders: the joints move out and take the body with them
  // a person's size is in the joints and the bind matrices, not in a scale on the figure, so strides and reaches see a body of that height
  const S = new T.Matrix4().makeScale(s, s, s), skel = new T.Skeleton(bones, J.keep.map((i) => S.clone().multiply(body.ibm[i]))), sphere = new T.Sphere(new T.Vector3(0, H * 0.5, 0), H * 0.95);
  let geo = J.g, ranges = J.ranges;
  const mat = material(o, body, head, { bodyKey: bk, uni }), mesh = new T.SkinnedMesh(geo, mat); mesh.bind(skel, IDENT); mesh.boundingSphere = sphere; g.add(mesh);
  const A = body.at, hy = A.head.y + hi.eyes[1] - 0.008, Jm = { hip: A.thL.y, hipX: A.thL.x, knee: A.knL.y, ankle: A.ftL.y, waist: A.spine.y, chest: A.chest.y, neck: A.neck.y, headJ: A.head.y, sh: A.shL.y, shX: A.shL.x, elbow: A.elL.y, wrist: A.haL.y, head: hy }; for (const k in Jm) Jm[k] *= s;
  const rig = { g, root, B, mesh, H, s, real: true, body: bk, face: hk, level: 0, hipY: bi.hipY * s, thigh: bi.thigh * s, shin: bi.shin * s, cur: {}, tris: ranges[0][1] / 3, u: uni, skull: hi.skull, J: Object.keys(Jm).reduce((q, n) => { q[n] = Jm[n] / H; return q; }, { headK: 1 }), eyeY: (A.head.y + hi.eyes[1]) * s };
  // the face lives by itself: each time he is drawn, by the clock and by how fast he has been going. rig.look(point) and rig.mood({ smile, brow, jaw, effort }) steer it
  const life = RP.face.life(uni, (o.seed || 0) + faces++ * 0.37 + 1), was = new T.Vector3(1e9, 0, 0), now3 = new T.Vector3(); let last = 0, speed = 0; rig.look = life.look; rig.mood = life.mood;
  rig.live = (t) => { const dt = t - last; if (dt < 0.004 && dt >= 0) return; last = t; const m = root.matrixWorld.elements; now3.set(m[12], 0, m[14]); const d = now3.distanceTo(was); was.copy(now3); if (dt > 0 && dt < 0.2 && d < dt * 14) speed += (d / dt - speed) * Math.min(1, dt * 4); if (rig.level < 2) life.tick(t, speed, B.head); };
  mesh.onBeforeRender = () => { rig.live(performance.now() / 1000); const r = ranges[rig.level]; geo.setDrawRange(r[0], r[1]); }; mesh.onBeforeShadow = () => { const r = ranges[3]; geo.setDrawRange(r[0], r[2]); };
  if (o.extra) { // what the game hangs on a person, made where he stands at rest in metres (as for MK.human): taken back to where the modelled figure has it
    const L = []; o.extra((e, bone) => { MK.bind(e, typeof bone === 'string' ? MK.bones.indexOf(bone) : bone); L.push(e); return e; }, Object.assign({ headK: 1 }, Jm));
    if (L.length) { const e = MK.join(L), P = e.attributes.position, N = e.attributes.normal, SI = e.attributes.skinIndex, SW = e.attributes.skinWeight, el = M1.elements;
      for (let i = 0; i < P.count; i++) { for (let k = 0; k < 16; k++) el[k] = 0; for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (w <= 0) continue; const a = body.A[J.keep[SI.getComponent(i, c)]].elements; for (let k = 0; k < 16; k++) el[k] += a[k] * w; }
        M2.copy(M1).invert(); V1.set(P.getX(i) / s, P.getY(i) / s, P.getZ(i) / s).applyMatrix4(M2); P.setXYZ(i, V1.x, V1.y, V1.z); V1.set(N.getX(i), N.getY(i), N.getZ(i)).transformDirection(M2); N.setXYZ(i, V1.x, V1.y, V1.z); }
      if (o.oneMesh) { const w = weld(J, e); geo = mesh.geometry = w.g; ranges = w.ranges; rig.tris = ranges[0][1] / 3; }
      else { const x = rig.extra = new T.SkinnedMesh(e, MK.mat({ skin: true, low: o.low, rim: o.rim, rimColor: o.rimColor })); x.bind(skel, IDENT); x.boundingSphere = e.boundingSphere = sphere; g.add(x); } }
  }
  rig.hand = (left) => { const h = left ? B.haL : B.haR; if (!h.grip) { h.grip = new T.Object3D(); h.grip.position.set((left ? -0.0126 : 0.0126) * H, -0.0378 * H, -0.0046 * H); h.add(h.grip); } return h.grip; };      // a point in the curl of the fingers
  // px: how tall he is on the screen. Which size of mesh that needs (with a little give, so nobody flickers between two)
  rig.size = (px) => { const k = rig.level, a = k < 1 ? 330 : 370, b = k < 2 ? 100 : 112; rig.level = px > a ? 0 : px > b ? 1 : 2; };
  // for somebody looked at close up (a Locker): the full-size pictures of his face, where the game loaded the half-size ones. He wears those until the others come, and keeps them if they can't be had
  rig.sharpen = () => { if (head.half) sharpOf(hk).then((t) => { uni.uHeadC.value = t.map; uni.uHeadN.value = t.nrm; }).catch((e) => console.warn(e)); return rig; };
  rig.shadow = (c, r) => { mesh.castShadow = c; mesh.receiveShadow = r == null ? c : r; if (rig.extra) { rig.extra.castShadow = c; rig.extra.receiveShadow = mesh.receiveShadow; } };
  // (the mesh itself stays: others wear it, and the next man will)
  rig.dispose = () => { mat.dispose(); if (geo !== J.g) geo.dispose(); if (rig.extra) { rig.extra.geometry.dispose(); rig.extra.material.dispose(); } skel.dispose(); };
  return rig;
};
})();
