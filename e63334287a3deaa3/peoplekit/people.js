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
 * rig.level (0 close, 1, 2 far) just before each draw; shadows use the smallest and leave out the hair.
 * How it works, how to add a body, and what must not break: _docs/site/peoplekit.md.
 */
(function () {
'use strict';
const T = window.THREE, MK = window.MK || { clamp: (v, a, b) => Math.min(b, Math.max(a, v)), rgb: (c) => (T ? new T.Color(c).convertSRGBToLinear().toArray() : null), linear: true };      // (rgb: for a game that does not load modelkit.js)
if (!T || window.RealPeople || parseInt(T.REVISION, 10) < 152) return;
const RP = window.RealPeople = { ready: false, body: {}, head: {} }, VERSION = '5', TAU = Math.PI * 2, { clamp } = MK;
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
// The heads: whose hair looks like which of MK.human's styles, and `b` how much beard (0-1). own: in this folder, else in Longspur's
const HEADS = RP.heads = {
  fair: { own: 1, s: ['buzz', 'fade', 'short'], b: 0 }, stubble: { own: 1, s: ['short', 'buzz'], b: 0.5 }, crop: { own: 1, s: ['short', 'fade'], b: 0.1 }, blond: { own: 1, s: ['short', 'side', 'flat'], b: 0 },
  buzz: { own: 1, s: ['buzz', 'fade'], b: 0 }, fringe: { own: 1, s: ['side', 'long', 'bun'], b: 0 }, sleek: { own: 1, s: ['side', 'flat', 'short'], b: 0 }, short: { own: 1, s: ['short', 'fade'], b: 0 }, goatee: { own: 1, s: ['short', 'fade', 'side'], b: 0.8 },
  quiff: { own: 1, s: ['side', 'flat', 'short'], b: 0.2 }, waves: { own: 1, s: ['long', 'bun', 'side', 'pony'], b: 0 }, locs: { own: 1, s: ['locs', 'long', 'bun'], b: 0.3 }, afro: { own: 1, s: ['afro', 'flat'], b: 0.6 },
  wool: { s: ['short', 'fade'], b: 0.3 }, rolled: { s: ['short', 'side'], b: 0 }, h_curly: { s: ['buzz', 'fade', 'short', 'bald', 'flat'], b: 0.1 }, suit: { s: ['buzz', 'fade', 'short', 'bald'], b: 0.1 }, h_dark: { s: ['side', 'long'], b: 0.4 }, vest: { s: ['bald'], b: 0 }, shirt: { s: ['short', 'side'], b: 0 }
};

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
const asked = {};
// { bodies, heads: names (heads left out: all of them), small: half-size pictures for everything, or 'heads' for the heads only }. Can be called again for more
RP.load = function (o) {
  o = o || {}; const lite = o.small === true, bodies = o.bodies || ['kit'], heads = o.heads || Object.keys(HEADS), jobs = [];
  const tools = RP.tools || (RP.tools = (T.GLTFLoader ? Promise.resolve() : script('/lib/three/r187/three-addons.min.js')).then(() => (window.MeshoptDecoder ? null : script(HERE + '../motionkit/meshopt_decoder.js'))).then(() => window.MeshoptDecoder.ready));
  const get = (k, into, url) => { if (into[k]) return; const id = url; jobs.push(asked[id] || (asked[id] = tools.then(() => new Promise((ok, no) => { const l = new T.GLTFLoader(); l.setMeshoptDecoder(window.MeshoptDecoder); l.load(url + '?v=' + VERSION, ok, undefined, () => no(new Error('could not load ' + url))); })).then((g) => { into[k] = template(g); }))); asked[id].catch(() => { delete asked[id]; }); };
  for (const k of bodies) get(k, RP.body, (OWN[k] ? HERE + 'assets/' : SHARED) + 'b_' + k + (lite ? '_s' : '') + '.glb');
  for (const k of heads) get(k, RP.head, (HEADS[k] && HEADS[k].own ? HERE + 'assets/' : SHARED) + 'h_' + k + (lite || o.small === 'heads' ? '_s' : '') + '.glb');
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

function join(bk, hk, fingers, tight) {
  const key = bk + '+' + hk + (fingers ? '+f' : '') + (tight ? '+t' : ''); if (joined[key]) return joined[key];
  const b = RP.body[bk], h = RP.head[hk], keep = [], to = b.joints.map((j) => { const f = /^[timrp][123]([LR])$/.exec(j.name); return f && !fingers ? 'ha' + f[1] : j.name; });
  b.joints.forEach((j, i) => { if (to[i] === j.name) keep.push(i); }); const slot = to.map((n) => keep.findIndex((i) => b.joints[i].name === n));
  const parts = [[b.geo.Body, 0, 1], [b.geo.Collar, 1, h.info.uS || 1], [h.geo.Head, 1, 1], [h.geo.Hair, 2, 1]].filter((p) => p[0]), n = parts.reduce((s, p) => s + p[0].attributes.position.count, 0);
  const P = new Float32Array(n * 3), N = new Int8Array(n * 4), U = new Uint16Array(n * 2), M = new Uint8Array(n * 4), K = new Uint8Array(n * 4), S = new Uint8Array(n * 4), W = new Uint8Array(n * 4); let v = 0; const base = new Map();
  for (const [g, part, us] of parts) {
    const A = g.attributes, c = A.position.count; base.set(g, v);
    for (let i = 0; i < c; i++, v++) {
      P[v * 3] = A.position.getX(i); P[v * 3 + 1] = A.position.getY(i); P[v * 3 + 2] = A.position.getZ(i); N[v * 4] = A.normal.getX(i) * 127; N[v * 4 + 1] = A.normal.getY(i) * 127; N[v * 4 + 2] = A.normal.getZ(i) * 127;
      U[v * 2] = A.uv.getX(i) * us * 65535; U[v * 2 + 1] = A.uv.getY(i) * 65535; K[v * 4] = part * 100;
      for (let q = 0; q < 4; q++) { M[v * 4 + q] = A._mat.getComponent(i, q) * 255 + 0.5; S[v * 4 + q] = slot[A.skinIndex.getComponent(i, q)]; W[v * 4 + q] = A.skinWeight.getComponent(i, q) * 255 + 0.5; }
    }
  }
  if (tight) tighten(P, N, M, S, W, b.geo.Body);
  const I = [], ranges = [], put = (g, own) => { if (!g) return; const o = base.get(own || g), ix = g.index; for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + o); };
  for (let l = 0; l < 3; l++) { const s = I.length; put(l ? b.geo['LOD' + l] : b.geo.Body, b.geo.Body); put(b.geo.Collar); put(l ? h.geo['LOD' + l] : h.geo.Head, h.geo.Head); const e = I.length; put(h.geo.Hair); ranges.push([s, I.length - s, e - s]); }
  const g = new T.BufferGeometry(), at = (nm, a, k, z) => g.setAttribute(nm, new T.BufferAttribute(a, k, z));
  at('position', P, 3); at('normal', N, 4, true); at('uv', U, 2, true); at('aMat', M, 4, true); at('aPart', K, 4); at('skinIndex', S, 4); at('skinWeight', W, 4, true); g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 2);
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
  add('aTint', 3, Uint16Array, true, (i, c) => unit(col ? col.getComponent(i, c) : 1, 65535)); add('aSurf', 3, Uint8Array, true, (i, c) => unit((srf ? srf.getComponent(i, c) : c ? 0 : 0.8) * (c === 2 ? 0.5 : 1), 255));
  const old = J.g.index.array, own = e.index.array, I = [], ranges = [];
  for (const [start, count, bare] of J.ranges) { const at = I.length; for (let i = start; i < start + bare; i++) I.push(old[i]); for (let i = 0; i < own.length; i++) I.push(own[i] + n); const skin = I.length - at; for (let i = start + bare; i < start + count; i++) I.push(old[i]); ranges.push([at, I.length - at, skin]); }
  g.setIndex(new T.BufferAttribute(n + m > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.boundingSphere = J.g.boundingSphere; e.dispose();
  return { g, ranges };
}

// ---------- how a person is shaded ----------
// The pictures: colour.rgb cloth and skin, colour.a the cloth that takes the first dye (on `kit`: that takes the kit picture); normal.rg
// the surface's tilt, normal.b its gloss, normal.a the second dye (on `kit`: a half for socks, full for boots). On hair colour.a is how
// solid it is. Dyed cloth is bleached to one pale gray (0.617 in linear light). aMat: x skin, y skin drawn in one plain colour, z eyeball, w which garment.
// The material's own `map` is the game's kit picture; it is looked up by where a point is on the figure (vRest), not by the mesh's uv.
const PRE = `
uniform sampler2D uBodyC, uBodyN, uHeadC, uHeadN; uniform vec3 uSkinB, uSkinH, uFlat, uA, uB2, uSleeve, uCuff, uTrim, uSock, uSockT, uShoe, uSole, uGlove, uBandL, uBandR, uLegL, uLegR;
uniform vec4 uOn, uOn2, uSh, uEl, uHand, uBox, uBox2, uTop, uHB, uHBy, uCrew; uniform vec3 uArm, uShoeT; uniform float uVest; varying vec4 vMat; varying float vPart; varying vec3 vRest;
uniform vec4 uTrou, uBelt, uArmL, uArmR; uniform vec3 uStripe; varying vec3 vTint, vSurf; float rpGlow = 0.0, rpMetal = 0.0;
vec3 rpN = vec3(0.5, 0.5, 0.1); float rpSkin = 0.0, rpRough = 0.8, rpEye = 0.0, rpHair = 0.0; vec2 rpKit = vec2(0.5, 0.02);
float rpLit(vec3 c) { return clamp(dot(c, vec3(0.3333)) / 0.617, 0.0, 1.6); }`;
const MAP = `
 vec2 rpUv = vMapUv, rdx = dFdx(vMapUv), rdy = dFdy(vMapUv); vec4 rc, rn;
 if (vPart < 50.0) { rc = textureGrad(uBodyC, vMapUv, rdx, rdy); rn = textureGrad(uBodyN, vMapUv, rdx, rdy); } else { rc = textureGrad(uHeadC, vMapUv, rdx, rdy); rn = textureGrad(uHeadN, vMapUv, rdx, rdy); }
 if (vPart > 230.0) {      // what the game hangs on him, in one mesh with him (o.oneMesh): its own colour on the game's picture, and its own shine and glow
  vec4 tx = textureGrad(map, vMapUv, rdx, rdy); diffuseColor = vec4(tx.rgb * vTint, tx.a); rpRough = vSurf.x; rpMetal = vSurf.y; rpGlow = vSurf.z * 2.0; rpN.b = 1.0; rpKit = vMapUv;
 }
 else if (vPart > 150.0) { if (rc.a < 0.4) discard; rpHair = 1.0; rpRough = 0.72; diffuseColor.rgb = rc.rgb; }
 else {
  rn.xyz = mix(rn.xyz, vec3(0.5, 0.5, 0.1), vMat.y); rc.rgb = mix(rc.rgb, uFlat, vMat.y); rpN = rn.xyz; rpEye = vMat.z; rpSkin = vMat.x;
  vec3 col = rc.rgb * mix(vec3(1.0), vPart < 50.0 ? uSkinB : uSkinH, vMat.x) * (1.0 - 0.42 * vMat.z);
  if (vPart < 50.0) {
#ifdef RP_KIT
   vec3 p = vRest, gx = dFdx(vRest), gy = dFdy(vRest); float sd = p.x < 0.0 ? -1.0 : 1.0, shade = rpLit(rc.rgb);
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
   col = cv; rpSkin *= 1.0 - max(cvd, clamp(kit + sock + boot, 0.0, 1.0)); rpN.xy = mix(rpN.xy, vec2(0.5), cvd * 0.5);
#else
   col *= mix(vec3(1.0), uA, rc.a) * mix(vec3(1.0), uB2, rn.a * (1.0 - rc.a));
#endif
  }
  diffuseColor.rgb = col; rpRough = mix(mix(rpRough, 0.5, rpN.b * 0.5), mix(0.62, 0.42, rpN.b), rpSkin); rpRough = mix(rpRough, 0.08, rpEye);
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
    s.vertexShader = 'attribute vec3 aTint, aSurf; uniform vec2 uCap; uniform vec3 uCapR, uGirth; uniform vec4 uTrou; uniform float uPads; varying vec3 vTint, vSurf; attribute vec4 aMat; attribute vec4 aPart; uniform float uFat; uniform vec4 uLimb, uHem; varying vec4 vMat; varying float vPart; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTint = aTint; vSurf = aSurf; vMat = aMat; vPart = aPart.x; vRest = position; if (aPart.x < 50.0) { float ax = abs(position.x), am = smoothstep(uLimb.z, uLimb.z + 0.07, ax) * step(0.9, position.y) * (1.0 - smoothstep(uLimb.w - 0.05, uLimb.w, ax)), lg = 1.0 - smoothstep(0.75, 0.95, position.y); transformed += normal * mix(mix(uFat, uLimb.y, lg), uLimb.x, am) * (1.0 - aMat.x * 0.4) * smoothstep(0.1, 0.4, position.y); if (uHem.x > 0.0 && ax < 0.3 && position.y > uHem.w && position.y < 0.98) { float y = position.y, d = y > uHem.z ? (0.98 - y) / (0.98 - uHem.z) : (y - uHem.w) / (uHem.z - uHem.w); transformed.y -= uHem.x * d; if (y > uHem.z - 0.004) transformed.xz += normal.xz * uHem.y * d; } }' + SHAPE);
    s.fragmentShader = PRE + '\n' + s.fragmentShader
      .replace('#include <map_fragment>', MAP)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = rpRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = rpMetal;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if (rpHair > 0.5) normal = nonPerturbedNormal = normalize(vNormal);')      // hair is lit as one round head of it, whichever way a card faces
      .replace('#include <normal_fragment_maps>', 'if (rpHair < 0.5) {\n' + NMAP + '\n}')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = mix(0.3, 1.0, max(max(rpSkin, rpEye), rpN.b)); if (rpHair > 0.5) { material.specularColor *= 0.35; material.specularF90 = 0.12; }')
      .replace('#include <lights_fragment_begin>', ['#include <lights_fragment_begin>',
        low ? '' : '#if NUM_DIR_LIGHTS > 0\n { float nl = dot(normal, directLight.direction), band = smoothstep(-0.5, 0.25, nl) * (1.0 - smoothstep(0.0, 0.75, nl)); reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * material.diffuseColor * vec3(1.0, 0.3, 0.18) * band * rpSkin * 0.28; }\n#endif'].join('\n'))      // light carries on a little way past the edge of a shadow on skin, and comes out red
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * rpGlow;' + (rim ? '\n { float rf = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0); totalEmissiveRadiance += (diffuseColor.rgb * 0.7 + 0.12 * (1.0 - rpHair)) * vec3(' + rc + ') * (rf * rf * rf * ' + (rim * 0.6).toFixed(3) + ' * (0.35 + 0.65 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0))); }' : ''));
  };
  m.customProgramCacheKey = () => 'rp1:' + (low ? 'l' : 's') + rim + rc;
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
RP.pick = function (skin, style, beard, seed, used) {
  const L = lab(MK.rgb(skin)), list = Object.keys(RP.head).filter((k) => HEADS[k]).map((k) => { const h = HEADS[k], i = h.s.indexOf(style); return [k, Math.abs(lab(lin(RP.head[k].info.tone)) - L) * 3.5 + (i < 0 ? 0.9 : i * 0.12) + Math.abs(h.b - (beard || 0)) * 0.35 + (used && used[k] || 0) * 0.7]; }).sort((a, b) => a[1] - b[1]);
  const near = list.filter((q) => q[1] < list[0][1] + 0.45); const f = near[Math.floor(Math.abs(seed || 0) * 7.13) % near.length][0]; if (used) used[f] = (used[f] || 0) + 1; return f;
};

// ---------- one person ----------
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
  mesh.onBeforeRender = () => { const r = ranges[rig.level]; geo.setDrawRange(r[0], r[1]); }; mesh.onBeforeShadow = () => { const r = ranges[2]; geo.setDrawRange(r[0], r[2]); };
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
  rig.shadow = (c, r) => { mesh.castShadow = c; mesh.receiveShadow = r == null ? c : r; if (rig.extra) { rig.extra.castShadow = c; rig.extra.receiveShadow = mesh.receiveShadow; } };
  // (the mesh itself stays: others wear it, and the next man will)
  rig.dispose = () => { mat.dispose(); if (geo !== J.g) geo.dispose(); if (rig.extra) { rig.extra.geometry.dispose(); rig.extra.material.dispose(); } skel.dispose(); };
  return rig;
};
})();
