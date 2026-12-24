/*
 * Longspur: the people's bodies (LS.people). Everyone on two legs is put together here from two files made by
 * tools/people out of free avatars (Microsoft Rocketbox, MIT: see CREDITS.md): a BODY (clothes and hands) and a HEAD
 * (face and hair). All the men stand on one skeleton and all the women on another, so any head goes on any body of the
 * same build, the cloth takes a dye, and nobody in the basin has a twin. What an avatar cannot bring to 1884 is made
 * here in code and fitted to each person: the hat, a bandana over the face or round the neck, the gun belt and
 * holster, a badge, and a long skirt.
 *
 *   LS.people.load()                 fetches the files, while the loading screen is up
 *   LS.people.person(look) -> rig    a person from the game's own words for one (folk.js): { seed, woman, team, hat,
 *                                    mask, star, holster, shirt, vest, pants, h, body, head, hatKind, kerchief }
 *   LS.people.make(spec) -> rig      { g, root, B, mesh, H, hipY, thigh, shin, cur, eyeY, hand(left), curl(left, [t, i, m, r, p]),
 *                                    holstered(on), lod(n), shadow(on), dispose() }: what folk.js and motion.js pose, the
 *                                    same shape of thing the shared model maker's MK.human gave them. hand(): a point in
 *                                    the curl of that hand's fingers, where the middle of a held grip goes; holstered():
 *                                    whether the revolver (arms.js) shows in the holster
 *   LS.people.pictures               'full' | 'mixed' | 'small': which size of picture this device was given (see load)
 *       spec: { body, head: file names, h: metres, a, b: the body's two dyes (hex), tone: skin lighter or darker,
 *               dust: 0..1, hat: { kind, c, band, tilt }, mask: colour, kerchief: colour, belt: 1, star: 1, skirt: colour }
 *
 * The skeleton: the seventeen joints the game always posed its people by (hips spine chest neck head, sh el ha, th kn
 * ft; at rest the arms HANG and every joint's axes are the world's: x to the figure's left, y up, z forward), then a
 * toe joint a foot and three joints a finger (t i m r p + 1 2 3 + L R; turning one about its own x closes it). The
 * avatars are modelled with their arms out; the files' bind matrices hold that, so nothing here has to know it.
 *
 * A person's size is in the joints, not in a scale on the figure: each joint sits `s` times further from its parent
 * and the bind matrices carry the same `s`, so strides, reaches and the motion library all see a body of that height.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, gfx = LS.gfx, { clamp, lerp, smooth } = LS, TAU = Math.PI * 2;
const people = LS.people = { ready: false, body: {}, head: {} }, VERSION = '1';
people.dir = document.currentScript ? document.currentScript.src.replace(/js\/[^/]*$/, '') + 'assets/people/' : 'assets/people/';

// ---------- the cast ----------
// Colours a dye can be, by what the cloth is. They are 1880s colours: vegetable dyes, undyed wool, canvas, denim.
const PAL = {
  shirt: ['#d9d0bd', '#b9b3a2', '#9aa3a8', '#a8644c', '#7f8c6c', '#c9b089', '#8793a3', '#b8a27a', '#6f6a5f', '#c9c2b2'],
  check: ['#a8473a', '#4f6b52', '#3f5673', '#8a6a3c', '#6e3f3a', '#5a5a5a', '#b08a52'],
  rough: ['#6f6a5f', '#5a4a3c', '#7a3f35', '#4f5a4a', '#8a7a62', '#3d4654', '#77634f'],
  vest: ['#3a2e23', '#4b3a2c', '#2b2f3a', '#5a4632', '#3d4034', '#5b2f28', '#6b6258', '#232221'],
  pants: ['#3a3530', '#4a4034', '#2f3640', '#5b4a38', '#44403a', '#6b6048'],
  denim: ['#3f4c63', '#4b5568', '#2f3847', '#5a5347', '#3d3a36', '#4f4638'],
  coat: ['#6b5840', '#3a342d', '#544c3c', '#2a2827', '#74674f', '#4a3a2a'],
  dark: ['#2a2827', '#33302c', '#3a2e23', '#2b2f3a', '#3d3a36'],
  dress: ['#6b4a5a', '#4f6272', '#7a6a48', '#5a6b4f', '#8a5348', '#77706a', '#3f4a5c', '#b7a98f', '#7d5a3c'],
  hat: ['#3a2c20', '#5a4632', '#1f1b18', '#8a7658', '#b9a888', '#4a4038', '#6e5a44'],
  straw: ['#c9b27c', '#b89f6a', '#d6c494'],
  kerchief: ['#8a2f25', '#2f4a6b', '#b08a3a', '#3d5a3f', '#5a2f3f', '#c9c2b2']
};
// A body: what its two dyes colour (and so which of a look's colours goes where), and who may wear it.
const BODY = {
  vest: { a: 'shirt', b: 'vest', tie: 1 }, plaid: { a: 'check', b: 'denim' }, work: { a: 'shirt', b: 'denim' }, hunter: { a: 'coat', b: 'vest', coat: 1 },
  wool: { a: 'shirt', b: 'coat', coat: 1 }, tweed: { a: 'shirt', b: 'coat', coat: 1 }, linen: { a: 'shirt', b: 'pants' }, rolled: { a: 'shirt', b: 'denim' },
  shirt: { a: 'shirt', b: 'pants' }, suit: { a: 'shirt', b: 'dark', tie: 1, coat: 1 }, duster: { a: 'shirt', b: 'coat', tie: 1, coat: 1 }, ranch: { a: 'shirt', b: 'pants' },
  apron: { woman: 1, a: 'dress', skirt: 1 }, jacketf: { woman: 1, a: 'dress', skirt: 1 }, blouse: { woman: 1, a: 'dress', skirt: 1 }, knit: { woman: 1, a: 'dress', skirt: 1 }, brownf: { woman: 1, a: 'dress', skirt: 1 },
  coatf: { woman: 1, a: 'coat', b: 'pants', coat: 1 }                                  // a long coat and trousers: the sheriff's
};
const HEAD = {
  vest: {}, hunter: {}, wool: {}, tweed: {}, linen: {}, rolled: {}, shirt: {}, suit: {}, duster: {}, h_curly: {}, h_dark: {},
  sheriff: { woman: 1 }, jacketf: { woman: 1 }, coatf: { woman: 1 }, blouse: { woman: 1 }, knit: { woman: 1 }, brownf: { woman: 1 }, leatherf: { woman: 1 }
};
const TOWN_M = ['vest', 'plaid', 'work', 'hunter', 'wool', 'tweed', 'linen', 'rolled', 'shirt'], GANG_M = ['ranch', 'plaid', 'work', 'hunter', 'wool', 'rolled', 'duster', 'linen'], TOWN_F = ['apron', 'jacketf', 'blouse', 'knit', 'brownf'];
// faces anyone may have. Two are kept for one person each: the player's and Sheriff Brandt's
const POOL_M = Object.keys(HEAD).filter((k) => !HEAD[k].woman && k !== 'hunter'), POOL_F = Object.keys(HEAD).filter((k) => HEAD[k].woman && k !== 'sheriff');
const BASE_H = { man: 1.8, woman: 1.72 }, IDENT = new T.Matrix4(), FING = ['t', 'i', 'm', 'r', 'p'];
const QX = new T.Quaternion(), XA = new T.Vector3(1, 0, 0), M1 = new T.Matrix4(), M2 = new T.Matrix4(), V1 = new T.Vector3();

// ---------- loading ----------
function template(g) {
  const t = { geo: {} }; let sk = null;
  g.scene.traverse((o) => {
    if (o.userData && o.userData.part) t.info = o.userData;
    if (!o.isSkinnedMesh) return;
    t.geo[String(o.userData.name || o.name).replace(/_\d+$/, '')] = o.geometry; sk = sk || o.skeleton;
    if (o.material.map && !t.map) t.map = o.material.map; if (o.material.normalMap && !t.nrm) t.nrm = o.material.normalMap;
  });
  const bones = sk.bones; t.joints = bones.map((b) => ({ name: b.name, up: bones.indexOf(b.parent), p: b.position.clone(), q: b.quaternion.clone() })); t.ibm = sk.boneInverses.map((m) => m.clone());
  t.bi = {}; t.joints.forEach((j, i) => { t.bi[j.name] = i; });
  // where every joint is with the figure standing at rest, and what takes a point of the modelled figure there
  t.rest = []; t.A = []; t.at = {};
  t.joints.forEach((j, i) => { const m = new T.Matrix4().compose(j.p, j.q, new T.Vector3(1, 1, 1)); if (j.up >= 0) m.premultiply(t.rest[j.up]); t.rest.push(m); t.A.push(m.clone().multiply(t.ibm[i])); t.at[j.name] = new T.Vector3().setFromMatrixPosition(m); });
  const low = gfx.Q && gfx.Q.name === 'low'; t.map.anisotropy = low ? 2 : 8; if (t.nrm) t.nrm.anisotropy = low ? 1 : 4;
  return t;
}
let loading = null;
people.load = function () {
  if (loading) return loading;
  if (!T.GLTFLoader || !window.MeshoptDecoder) return (loading = Promise.reject(new Error('the model loader did not load')));
  // Which pictures. Phones and the Low setting take the files whose pictures are half the size, for everyone: a quarter
  // of the memory and half the download. Medium, and a computer with 4 GB or less, takes them for the bodies only (all
  // but the player's, which the camera sits behind): faces keep their detail.
  const q = gfx.Q && gfx.Q.name, lite = q === 'low' || LS.COARSE, mid = !lite && (q === 'med' || (navigator.deviceMemory || 8) <= 4); people.small = !!lite; people.pictures = lite ? 'small' : mid ? 'mixed' : 'full';
  const get = (f, into, k, sm) => new Promise((res, rej) => { const l = new T.GLTFLoader(); l.setMeshoptDecoder(window.MeshoptDecoder); l.load(people.dir + f + sm + '.glb?v=' + VERSION, res, undefined, () => rej(new Error('could not load ' + f + sm + '.glb'))); }).then((g) => { into[k] = template(g); });
  loading = Promise.resolve(window.MeshoptDecoder.ready).then(() => Promise.all(Object.keys(BODY).map((k) => get('b_' + k, people.body, k, lite || (mid && k !== 'vest') ? '_s' : '')).concat(Object.keys(HEAD).map((k) => get('h_' + k, people.head, k, lite ? '_s' : ''))))).then(() => { people.ready = true; });
  return loading;
};
// the files start arriving as soon as the quality is known, while the land and the town are still being built; folk.js waits for them
LS.system({ name: 'people', order: 1.5, init() { people.load().catch(() => {}); } });

// ---------- how a person is shaded ----------
// The pictures: colour.rgb the cloth and skin, colour.a where the cloth takes this person's first dye; normal.rg the
// surface's tilt, normal.b its gloss, normal.a where the second dye goes. Each vertex says what it is (_mat: x skin,
// y skin to draw in one plain colour, z eyeball). Cloth is then worn and dusted: nobody in the basin has clean clothes, and boots least of all.
const NMAP = T.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
  'lsGloss = lsN.b; vec3 mapN = vec3( lsN.xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( max( 0.0, 1.0 - dot( mapN.xy, mapN.xy ) ) );');
if (NMAP === T.ShaderChunk.normal_fragment_maps) console.warn('Longspur: the people\'s normal map patch found nothing to edit');
function shade(m, u) {
  m.userData.u = u;
  m.onBeforeCompile = function (s) {
    const q = m.userData.u; s.uniforms.uTop = q.top; s.uniforms.uBot = q.bot; s.uniforms.uSkin = q.skin; s.uniforms.uWear = q.wear; s.uniforms.uFlat = q.flat; s.uniforms.uSkyC = LS.U.uSkyC; s.uniforms.uGrain = { value: gfx.noise };
    s.vertexShader = 'attribute vec4 _mat; varying vec4 vMat; varying vec3 vBind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat; vBind = position;');
    s.fragmentShader = 'uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uSkin; uniform vec3 uWear; uniform vec3 uFlat; uniform vec3 uSkyC; uniform sampler2D uGrain; varying vec4 vMat; varying vec3 vBind; float lsGloss = 0.12; float lsDust = 0.0; vec4 lsN;\n' + s.fragmentShader
      .replace('#include <map_fragment>', ['#include <map_fragment>',
        // (_mat.y: skin drawn in the head's plain colour, where its picture may have hair: see collar. An eye is in the shade of its lids)
        ' lsN = mix(texture2D( normalMap, vNormalMapUv ), vec4(0.5, 0.5, 0.1, 0.0), vMat.y); diffuseColor.rgb = mix(diffuseColor.rgb, uFlat, vMat.y);',
        ' diffuseColor.rgb *= mix(vec3(1.0), uTop, sampledDiffuseColor.a) * mix(vec3(1.0), uBot, lsN.a) * mix(vec3(1.0), uSkin, vMat.x) * (1.0 - 0.42 * vMat.z);',
        ' { float cl = (1.0 - vMat.x) * (1.0 - vMat.z); vec4 g1 = texture2D(uGrain, vBind.xy * 2.3 + vBind.z * vec2(1.3, 0.7) + uWear.z), g2 = texture2D(uGrain, vBind.zy * 19.0 + vBind.x * vec2(7.0, 3.0));',
        '   diffuseColor.rgb *= 1.0 + cl * uWear.x * ((g1.r - 0.5) * 0.5 + (g2.b - 0.5) * 0.22);',                                             // faded and darker patches, and the weave
        '   float low = smoothstep(0.55, 0.03, vBind.y); lsDust = cl * uWear.y * clamp(low * 0.75 + 0.1 + (g1.g - 0.5) * 0.9, 0.0, 1.0) * smoothstep(0.25, 0.6, g1.a + low * 0.5);',
        '   diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.225, 0.14), lsDust * 0.7); }'].join('\n'))
      .replace('#include <normal_fragment_maps>', NMAP + '\n roughnessFactor = mix(mix(mix(0.96, 0.5, lsGloss * (1.0 - lsDust)), mix(0.66, 0.4, lsGloss), vMat.x), 0.08, vMat.z);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = mix(0.3, 1.0, max(max(vMat.x, vMat.z), lsGloss));')
      .replace('#include <lights_fragment_begin>', [
        '#include <lights_fragment_begin>',
        '{ float nv = clamp(dot(normal, geometryViewDir), 0.0, 1.0), cloth = (1.0 - vMat.x) * (1.0 - vMat.z);',
        '#if NUM_DIR_LIGHTS > 0',
        // skin: the light carries on a little way past the edge of the shadow and comes back out red, as it does through a real ear or cheek
        '  float nl = dot(normal, directLight.direction), band = smoothstep(-0.5, 0.25, nl) * (1.0 - smoothstep(0.0, 0.75, nl));',
        '  reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * material.diffuseColor * vec3(1.0, 0.3, 0.18) * band * vMat.x * 0.28;',
        '#endif',
        // cloth: a soft sheen in the sky\'s colour where it turns away from the eye, so a dark coat keeps its shape; an eye always has a little sky in it
        '  float skyK = 0.45 + 0.55 * clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)) * 0.5 + 0.5, 0.0, 1.0);',
        '  reflectedLight.indirectSpecular += uSkyC * skyK * (pow(1.0 - nv, 2.5) * smoothstep(0.0, 0.45, nv) * cloth * 0.16 + vMat.z * 0.03); }'].join('\n'));
  };
  m.customProgramCacheKey = () => 'ls-person';
  return gfx.lit(m);
}
// Hair is a few layers of cut-out cards, lit as one round head of hair (the files' normals point out of the skull), and
// it casts no shadow: at a shadow's resolution each card drew a black patch on the next. Under a hat, what is above
// the band is not drawn (uHat: the band's height in the modelled head, and how it tips; 9 = no hat).
function shadeHair(m, u) {
  m.userData.u = u;
  m.onBeforeCompile = function (s) {
    s.uniforms.uHat = m.userData.u.hat;
    s.vertexShader = 'varying vec3 vBind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBind = position;');
    s.fragmentShader = 'uniform vec4 uHat; varying vec3 vBind;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'if (vBind.y + vBind.z * uHat.y > uHat.x) discard;\n#include <map_fragment>')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.35; material.specularF90 = 0.12;');
  };
  m.customProgramCacheKey = () => 'ls-hair';
  return gfx.lit(m);
}
// What is made in code (felt, leather, cotton, brass) has no picture: each vertex carries its colour and what it is
// made of (surf: roughness, metal, how coarse its grain is), and the grain is the game's noise picture laid on from three sides.
let gearMat = null;
function gearMaterial() {
  if (gearMat) return gearMat;
  const m = gearMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, metalness: 0, envMap: gfx.env || null, envMapIntensity: 0.6 });
  m.onBeforeCompile = function (s) {
    s.uniforms.uGrain = { value: gfx.noise };
    s.vertexShader = 'attribute vec3 surf; varying vec3 vSurf; varying vec3 vBind; varying vec3 vBN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = surf; vBind = position; vBN = normal;');
    s.fragmentShader = 'uniform sampler2D uGrain; varying vec3 vSurf; varying vec3 vBind; varying vec3 vBN; float lsH = 0.0;\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', ['#include <roughnessmap_fragment>',
        ' { vec3 w = abs(normalize(vBN)); w = w * w; w /= (w.x + w.y + w.z); float sc = mix(11.0, 6.0, vSurf.z);',
        '   vec4 g = texture2D(uGrain, vBind.yz * sc) * w.x + texture2D(uGrain, vBind.xz * sc) * w.y + texture2D(uGrain, vBind.xy * sc) * w.z;',
        '   vec4 b = texture2D(uGrain, vBind.xy * 2.1 + vBind.z * 1.3);',
        '   lsH = g.b * 0.7 + g.a * 0.3 * vSurf.z; roughnessFactor = clamp(vSurf.x + (g.g - 0.5) * 0.3, 0.06, 1.0);',
        '   diffuseColor.rgb *= mix(1.0, (0.78 + 0.44 * b.r) * (0.9 + 0.2 * g.b), 1.0 - vSurf.y); }'].join('\n'))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = vSurf.y;')
      .replace('#include <normal_fragment_maps>', ['#include <normal_fragment_maps>',
        ' { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec2 dh = vec2(dFdx(lsH), dFdy(lsH)) * (0.0009 + 0.0012 * vSurf.z) * (1.0 - vSurf.y);',
        '   vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2)); }'].join('\n'));
  };
  m.customProgramCacheKey = () => 'ls-gear';
  return gfx.lit(m);
}
const dye = (c, k) => { const q = MK.rgb(c == null ? '#ffffff' : c); k = (k == null ? 1 : k) / 0.617; return new T.Vector3(q[0] * k, q[1] * k, q[2] * k); };   // (the cloth in the pictures is bleached to 0.617)
people.dye = dye; people.gear = gearMaterial;       // (the horse's tack is lit the same way: tack.js)

// ---------- shapes fitted to a person ----------
// a sheet of points from fn(u, v) -> [x, y, z] (u, v: 0..1). wrap: the first and last columns are one edge. flip: it faces the other way
function sheet(nu, nv, fn, wrap, flip) {
  const cols = wrap ? nu : nu + 1, pos = new Float32Array(cols * (nv + 1) * 3), idx = []; let k = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) { const p = fn(i / nu, j / nv); pos[k++] = p[0]; pos[k++] = p[1]; pos[k++] = p[2]; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * cols + i, b = j * cols + (i + 1) % cols, c = a + cols, d = b + cols; if (flip) idx.push(a, d, b, a, c, d); else idx.push(a, b, d, a, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// How far a figure reaches out from an upright line through (ax, az), by height and by direction: what a belt, a skirt,
// a hat or a bandana lies on. at(a, y): the reach in direction a (0 the front, a quarter turn the figure's left) at
// height y; hang(a, y, top): the widest reach between y and top, which is where cloth hanging from `top` is at y.
function reach(sets, ax, az, y0, y1) {
  const NA = 32, dy = 0.015, ny = Math.ceil((y1 - y0) / dy) + 1, R = new Float32Array(NA * ny);
  for (const P of sets) for (let i = 0; i < P.length; i += 3) { const y = P[i + 1]; if (y < y0 - dy || y > y1 + dy) continue; const x = P[i] - ax, z = P[i + 2] - az, r = Math.hypot(x, z), ai = Math.round(((Math.atan2(x, z) / TAU + 1) % 1) * NA) % NA, yi = Math.round((y - y0) / dy);
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const q = yi + j; if (q < 0 || q >= ny) continue; const n = q * NA + (ai + k + NA) % NA; if (r > R[n]) R[n] = r; } }
  for (let q = 0; q < ny; q++) { let mx = 0; for (let k = 0; k < NA; k++) mx = Math.max(mx, R[q * NA + k]); for (let k = 0; k < NA; k++) if (!R[q * NA + k]) R[q * NA + k] = Math.max(R[q * NA + (k + 1) % NA], R[q * NA + (k + NA - 1) % NA]) || mx * 0.9; }
  const at = (a, y) => { const u = ((a / TAU) % 1 + 1) % 1 * NA, k = Math.floor(u) % NA, f = u - Math.floor(u), v = clamp((y - y0) / dy, 0, ny - 1), q = Math.floor(v), g = v - q, q1 = Math.min(ny - 1, q + 1), k1 = (k + 1) % NA;
    return lerp(lerp(R[q * NA + k], R[q * NA + k1], f), lerp(R[q1 * NA + k], R[q1 * NA + k1], f), g); };
  return { at, hang(a, y, top) { let m = at(a, top); for (let h = y; h < top; h += dy) m = Math.max(m, at(a, h)); return m; } };
}
// where a body's surface is with the figure standing at rest (its arms hanging), and which joint each point mostly follows
function standing(body) {
  if (body.stand) return body.stand;
  const g = body.geo.Body, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count, out = new Float32Array(n * 3), dom = new Uint8Array(n), e = M1.elements;
  for (let i = 0; i < n; i++) { let best = 0, bw = -1; for (let k = 0; k < 16; k++) e[k] = 0;
    for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c), b = SI.getComponent(i, c); if (w <= 0) continue; if (w > bw) { bw = w; best = b; } const a = body.A[b].elements; for (let k = 0; k < 16; k++) e[k] += a[k] * w; }
    V1.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(M1); out[i * 3] = V1.x; out[i * 3 + 1] = V1.y; out[i * 3 + 2] = V1.z; dom[i] = best; }
  const pick = (names) => { const ok = {}; for (const nm of names) ok[body.bi[nm]] = 1; const a = []; for (let i = 0; i < n; i++) if (ok[dom[i]]) a.push(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]); return new Float32Array(a); };
  return (body.stand = { all: out, trunk: pick(['hips', 'spine', 'chest', 'neck', 'head']), lower: pick(['hips', 'spine', 'thL', 'thR']) });
}
const points = (geo) => { const P = geo.attributes.position, a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { a[i * 3] = P.getX(i); a[i * 3 + 1] = P.getY(i); a[i * 3 + 2] = P.getZ(i); } return a; };
// A shape made where the figure stands at rest, taken back to where the modelled figure has it (the files' bind
// matrices are for that pose), so it can ride on any joint: a holster on a thigh, a skirt on both.
function bindTo(g, body, w) {
  MK.bind(g, typeof w === 'function' ? w : body.bi[w]);
  const P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, e = M1.elements;
  for (let i = 0; i < P.count; i++) { for (let k = 0; k < 16; k++) e[k] = 0; for (let c = 0; c < 4; c++) { const wt = SW.getComponent(i, c); if (wt <= 0) continue; const a = body.A[SI.getComponent(i, c)].elements; for (let k = 0; k < 16; k++) e[k] += a[k] * wt; }
    M2.copy(M1).invert(); V1.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(M2); P.setXYZ(i, V1.x, V1.y, V1.z); if (N) { V1.set(N.getX(i), N.getY(i), N.getZ(i)).transformDirection(M2); N.setXYZ(i, V1.x, V1.y, V1.z); } }
  return g;
}
const paint = (g, c, r, m, grain) => MK.paint(g, c, { r: r == null ? 0.9 : r, m: m || 0, e: grain == null ? 0.3 : grain });
const cloth = (col) => { const c = MK.rgb(col); return (x, y) => { const k = 0.9 + 0.12 * Math.sin(x * 190 + y * 40) * Math.sin(y * 160); return [c[0] * k, c[1] * k, c[2] * k]; }; };
// a head's outline, measured round the middle of its skull (the head file's own measurements, from the brow up)
function skull(body, head) {
  if (head.skull) return head.skull;
  const hi = head.info, sk = hi.skull, Hd = body.at.head, zc = Hd.z + (sk.zf + sk.zb) / 2;
  return (head.skull = { zc, R: reach([points(head.geo.Head)], Hd.x, zc, Hd.y + sk.chin - 0.13, Hd.y + sk.top + 0.02) });
}

// A hat fitted to that outline. kind: cattle (a creased crown, the brim curled at the sides) | flat (a flat crown and
// brim) | derby (a town man's round hat) | slouch (an old soft hat gone out of shape) | sun (a woman's wide straw hat)
const HATS = {
  cattle: { h: 0.118, taper: 0.15, crease: 0.024, pinch: 0.2, brim: 0.092, curl: 0.04, dip: 0.014, roll: 0.006 },
  flat: { h: 0.1, taper: 0.07, ring: 0.011, pinch: 0, brim: 0.088, curl: 0.006, dip: 0.004, roll: 0.008 },
  derby: { h: 0.114, taper: 0.05, dome: 1, pinch: 0, brim: 0.042, curl: 0.014, dip: 0, roll: 0.016 },
  slouch: { h: 0.108, taper: 0.17, crease: 0.03, pinch: 0.1, brim: 0.098, curl: 0.012, dip: 0.026, roll: 0, wave: 0.012 },
  sun: { h: 0.072, taper: 0.1, dome: 1, pinch: 0, brim: 0.115, curl: -0.012, dip: 0.02, roll: 0, wave: 0.006, bandH: 0.03 }
};
function hatBase(body, head, o) { const sk = head.info.skull; return { yb: body.at.head.y + sk.brow + (o.sit == null ? 0.012 : o.sit), tilt: o.tilt == null ? 0.07 : o.tilt }; }
function hat(body, head, o) {
  const st = HATS[o.kind] || HATS.cattle, sk = head.info.skull, S = skull(body, head), Hd = body.at.head, hb = hatBase(body, head, o), ct = Math.cos(hb.tilt), sn = Math.sin(hb.tilt);
  const ex = sk.x + 0.009, ez = (sk.zf - sk.zb) / 2 + 0.01, hc = st.h, sh = 0.017, rt = 1 - st.taper, NU = 24, F = [];
  // the hat's own outline: an oval no smaller than the head is anywhere under the band
  for (let i = 0; i < NU; i++) { const a = i / NU * TAU; F.push(Math.max(1 / Math.hypot(Math.sin(a) / ex, Math.cos(a) / ez), S.R.hang(a, hb.yb - 0.012, hb.yb + 0.03) + 0.004)); }
  for (let n = 0; n < 2; n++) { const G = F.slice(); for (let i = 0; i < NU; i++) F[i] = Math.max(G[i], (G[(i + 1) % NU] + G[(i + NU - 1) % NU] + G[i] * 2) / 4); }
  const fr = (u) => F[Math.round(u * NU) % NU], put = (x, y, z) => [Hd.x + x, hb.yb + y * ct - z * sn, S.zc + y * sn + z * ct];
  const crown = sheet(NU, 11, (u, v) => { const a = u * TAU, sa = Math.sin(a), ca = Math.cos(a), f = fr(u); let r, y;
    if (st.dome) { const q = v * Math.PI / 2; r = Math.pow(Math.cos(q), 0.75) * (1 - st.taper * v); y = hc * Math.sin(q); }
    else if (v <= 0.5) { const k = v / 0.5; r = 1 - st.taper * k; y = (hc - sh) * k; }
    else if (v <= 0.7) { const q = (v - 0.5) / 0.2 * Math.PI / 2; r = rt - (sh / ex) * (1 - Math.cos(q)); y = hc - sh + sh * Math.sin(q); }
    else { r = (rt - sh / ex) * (1 - (v - 0.7) / 0.3); y = hc; }
    let x = f * r * sa, z = f * r * ca; x *= 1 - st.pinch * smooth(0.25, 1, y / hc) * Math.pow(Math.max(0, ca), 1.4);
    if (!st.dome && v > 0.5) { const inn = smooth(0.5, 0.78, v);
      y -= (st.crease || 0) * Math.exp(-Math.pow(x / (0.3 * ex), 2)) * inn + (st.ring || 0) * smooth(0.7, 0.86, v) + (st.pinch ? 0.012 * Math.exp(-Math.pow((Math.abs(x) - 0.04) / 0.022, 2)) * Math.exp(-Math.pow((z - 0.035) / 0.04, 2)) * inn : 0); }
    return put(x, y, z); }, true);
  const brim = sheet(NU, 5, (u, v) => { const a = u * TAU, sa = Math.sin(a), ca = Math.cos(a), w = st.brim * v, f = fr(u);
    return put((f + w) * sa, -0.001 + st.curl * v * v * sa * sa - st.dip * v * ca * ca + st.roll * v * v * v + (st.wave ? st.wave * v * Math.sin(a * 3 + (o.seed || 0)) : 0), (f + w * 1.1) * ca); }, true, true);
  const bh = st.bandH || 0.022, band = sheet(NU, 2, (u, v) => { const a = u * TAU, y = 0.002 + bh * v, r = (st.dome ? Math.pow(Math.cos(y / hc * Math.PI / 2), 0.75) * (1 - st.taper * y / hc) : 1 - st.taper * y / (hc - sh)) * fr(u) + 0.0015; return put(r * Math.sin(a), y, r * Math.cos(a)); }, true);
  const c = MK.rgb(o.c), straw = o.kind === 'sun', felt = (x, y) => { const k = 0.9 + 0.14 * smooth(0, hc, y - hb.yb); return [c[0] * k, c[1] * k, c[2] * k]; };
  return [crown, brim].map((g) => bindTo(paint(g, felt, straw ? 0.8 : 0.95, 0, straw ? 0.95 : 0.2), body, 'head')).concat([bindTo(paint(band, o.band || MK.mix(o.c, '#000000', 0.55), straw ? 0.85 : 0.5, 0, straw ? 0.2 : 0.8), body, 'head')]);
}
// where the band of that hat is in the modelled head, for the hair: [height, tip]
function hatLine(body, head, o) { const hb = hatBase(body, head, o), t = Math.tan(hb.tilt); return [hb.yb + 0.006 + skull(body, head).zc * t, t]; }

// a bandana over the nose and mouth, hanging from the bridge of the nose, tied behind the head
function bandana(body, head, col) {
  const hi = head.info, Hd = body.at.head, sk = hi.skull, S = skull(body, head), R = S.R, eye = Hd.y + hi.eyes[1], chin = Hd.y + sk.chin, wide = (a) => Math.abs(a > Math.PI ? a - TAU : a);
  const top = (a) => eye - 0.021 + 0.014 * (1 - Math.cos(a)) * 0.5, bot = (a) => { const f = wide(a); return lerp(chin - 0.08, top(a) - 0.038, smooth(0, 1.5, f)) + 0.028 * smooth(0, 0.5, f) * (1 - smooth(0.5, 1.5, f)); };
  const g = sheet(30, 7, (u, v) => { const a = u * TAU, yt = top(a), y = lerp(yt, bot(a), v), front = 1 - smooth(1.2, 1.9, wide(a));
    let r = lerp(R.at(a, y), R.hang(a, Math.max(y, chin - 0.01), yt), front) + 0.0045; r *= 1 - 0.3 * smooth(chin - 0.01, chin - 0.09, y) * front; r += 0.004 * Math.sin(a * 7 + y * 60) * v * front;
    return [Hd.x + r * Math.sin(a), y, S.zc + r * Math.cos(a)]; }, true, true);
  const ky = top(Math.PI) - 0.02, knot = MK.at(MK.ball(0.016, 0.012, 0.012, 6), Hd.x, ky, S.zc - R.at(Math.PI, ky) - 0.008);
  return [bindTo(paint(g, cloth(col), 0.92, 0, 0.55), body, 'head'), bindTo(paint(knot, col, 0.92, 0, 0.55), body, 'head')];
}
// the same cloth worn down round the neck, its point on the chest. It lies on the collar and the chest but is never
// wider than a cloth tied round a neck can be, so it does not ride out over the shoulders
function kerchief(body, head, col) {
  const st = standing(body), nk = body.at.neck, ny = body.info.neckY, R = reach([st.trunk, points(body.geo.Collar), points(head.geo.Head)], 0, nk.z, ny - 0.19, ny + 0.05), wide = (a) => Math.abs(a > Math.PI ? a - TAU : a), k = body.info.woman ? 0.9 : 1;
  const neck = (a) => 1.3 / Math.hypot(Math.sin(a) / (0.062 * k), Math.cos(a) / (0.07 * k));
  const g = sheet(28, 7, (u, v) => { const a = u * TAU, f = wide(a), yt = ny + 0.022 - 0.02 * Math.cos(a), yb = lerp(ny - 0.135, ny - 0.03, smooth(0, 0.95, f)), y = lerp(yt, yb, v);
    const r = Math.min(R.hang(a, y, yt), Math.min(R.at(a, yt), neck(a)) + 0.8 * (yt - y)) + 0.006 + 0.005 * Math.sin(v * Math.PI) + 0.004 * Math.sin(a * 11 + v * 2) * (0.3 + v); return [r * Math.sin(a), y, nk.z + r * Math.cos(a)]; }, true, true);
  const ky = ny + 0.02, knot = MK.at(MK.ball(0.014, 0.011, 0.011, 6), 0, ky, nk.z - Math.min(R.at(Math.PI, ky), neck(Math.PI)) - 0.012);
  return [bindTo(paint(g, cloth(col), 0.92, 0, 0.55), body, 'chest'), bindTo(paint(knot, col, 0.92, 0, 0.55), body, 'chest')];
}
// a gun belt slung low on the right, its loops of cartridges round the back, and the holster
function gunBelt(body, o) {
  const st = standing(body), hy = body.at.hips.y, R = body.reachL || (body.reachL = reach([st.lower], 0, 0, hy - 0.5, hy + 0.3)), yc = (a) => hy + 0.07 + 0.032 * Math.sin(a), rr = (a) => Math.max(R.at(a, yc(a) - 0.02), R.at(a, yc(a) + 0.02)) + 0.005, h = 0.056;
  const strap = sheet(30, 3, (u, v) => { const a = u * TAU, edge = v === 0 || v === 1, r = rr(a) + (edge ? -0.004 : 0.004), y = yc(a) + (v < 0.5 ? h / 2 - (edge ? 0 : 0.003) : -h / 2 + (edge ? 0 : 0.003)); return [r * Math.sin(a), y, r * Math.cos(a)]; }, true, true);
  const L = [bindTo(paint(strap, o.c || '#3a2416', 0.62, 0, 1), body, 'hips')], at = (a, out, dy) => { const r = rr(a) + out; return [r * Math.sin(a), yc(a) + (dy || 0), r * Math.cos(a)]; };
  const bk = at(0.12, 0.006); L.push(bindTo(paint(MK.at(MK.box(0.05, 0.046, 0.008, 0.003), bk[0], bk[1], bk[2], 0, 0.12, 0), '#b8975a', 0.38, 0.9, 0), body, 'hips'));
  for (let i = 0; i < 13; i++) { const a = Math.PI * (0.62 + 0.76 * i / 12), p = at(a, 0.009); L.push(bindTo(paint(MK.tube([[p[0], p[1] - 0.02, p[2]], [p[0], p[1] + 0.022, p[2]]], 0.0058, 5, { straight: true }), '#b08d4a', 0.4, 0.85, 0), body, 'hips')); }
  // the holster hangs below the belt on the right hip, tipped a little back; its top is open for the gun
  const a0 = -Math.PI / 2 - 0.12, hp = at(a0, 0.02, -0.012), hol = MK.blob(10, 9, (d) => { const lo = smooth(0, -1, d[1]), w = 1 - 0.42 * lo; return [d[0] * 0.027 * (1 - 0.5 * lo), d[1] > 0 ? d[1] * 0.03 : d[1] * 0.2, d[2] * 0.05 * w - 0.045 * lo]; });
  L.push(bindTo(paint(MK.at(hol, hp[0] - 0.004, hp[1] - 0.05, hp[2]), o.c2 || '#4a2f1c', 0.58, 0, 1), body, (x, y) => { const t = 0.45 * smooth(hy + 0.02, hy - 0.16, y); return [body.bi.hips, 1 - t, body.bi.thR, t]; }));
  L.gun = [hp[0] - 0.004, hp[1] - 0.004, hp[2] - 0.03];      // where the revolver's trigger sits, so its frame is in the middle of the leather
  return L;
}
// a badge on the left of the chest
function star(body) {
  const P = standing(body).trunk, cy = body.at.chest.y + 0.135; let best = -1, bz = -9;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - 0.085) < 0.03 && Math.abs(P[i + 1] - cy) < 0.03 && P[i + 2] > bz) { bz = P[i + 2]; best = i; }
  if (best < 0) return [];
  const pos = [0, 0, 0.006], idx = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 2 ? 0.0125 : 0.027; pos.push(Math.sin(a) * r, Math.cos(a) * r, 0); } for (let i = 0; i < 12; i++) idx.push(0, 1 + (i + 1) % 12, 1 + i);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  return [bindTo(paint(MK.at(g, P[best], P[best + 1], bz + 0.006, -0.12, 0.25, 0), '#d8b04a', 0.3, 0.95, 0), body, 'chest')];
}
// A long full skirt. Each side goes with the thigh under it, more so toward the hem, and a little with the shin, so a
// walking leg carries the cloth with it instead of coming through.
function skirt(body, col, seed) {
  const st = standing(body), hy = body.at.hips.y, ky = body.at.knL.y, R = body.reachL || (body.reachL = reach([st.lower], 0, 0, hy - 0.5, hy + 0.3)), yw = hy + 0.118, yh = 0.075, r = LS.rand(seed * 31 + 5), p1 = r() * 6, p2 = r() * 6, c = MK.rgb(col), dust = MK.rgb('#8a7458');
  const fold = (a) => 0.6 * Math.sin(a * 9 + p1 + 0.8 * Math.sin(a * 3 + p2)) + 0.4 * Math.sin(a * 16 + p2);
  const g = sheet(36, 13, (u, v) => { const a = u * TAU, y = lerp(yw, yh, v), k = smooth(0.06, 1, v), ca = Math.cos(a), sa = Math.sin(a);
    const hem = Math.hypot(0.3 * sa, (ca > 0 ? 0.3 : 0.36) * ca), top = R.at(a, yw + 0.02) + 0.004, fit = Math.max(top, R.hang(a, y, yw - 0.03) + 0.01 * smooth(0, 0.12, v)); let rr = Math.max(fit, lerp(top, hem, Math.pow(v, 0.8))); rr *= 1 + (0.012 + 0.04 * k) * fold(a) * smooth(0, 0.08, v);
    return [rr * sa, y + 0.008 * Math.sin(a * 9 + p1) * v, rr * ca]; }, true, true);
  const cl = (x, y, z) => { const v = (yw - y) / (yw - yh), k = (0.9 + 0.14 * fold(Math.atan2(x, z)) * smooth(0.1, 0.6, v)) * (1 - 0.08 * v), d = 0.22 * smooth(0.7, 1, v); return [lerp(c[0] * k, dust[0], d), lerp(c[1] * k, dust[1], d), lerp(c[2] * k, dust[2], d)]; };
  const band = sheet(30, 2, (u, v) => { const a = u * TAU, rr = R.at(a, yw + 0.02) + 0.0065 - (v === 0 ? 0.004 : 0); return [rr * Math.sin(a), yw + 0.014 - 0.04 * v, rr * Math.cos(a)]; }, true, true);
  const bi = body.bi, w = (x, y) => { const t = 0.75 * smooth(hy - 0.03, hy - 0.5, y), l = smooth(-0.07, 0.07, x), k = 0.4 * smooth(ky, ky - 0.3, y), left = l > 0.5; return [bi.hips, 1 - t, bi.thL, t * l * (1 - k), bi.thR, t * (1 - l) * (1 - k), left ? bi.knL : bi.knR, t * k * (left ? l : 1 - l)]; };
  return [bindTo(paint(g, cl, 0.93, 0, 0.5), body, w), bindTo(paint(band, MK.mix(col, '#000000', 0.45), 0.8, 0, 0.6), body, 'hips')];
}

// the skin inside a body's collar is drawn from its head's picture; where that picture has the hair beside it, the
// collar's places in it are squeezed to match
function collar(body, uS) {
  const c = body.collar || (body.collar = {}); if (c[uS]) return c[uS];
  const g = body.geo.Collar.clone(), uv = g.attributes.uv, a = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { a[i * 2] = uv.getX(i) * uS; a[i * 2 + 1] = uv.getY(i); }
  g.setAttribute('uv', new T.BufferAttribute(a, 2)); return (c[uS] = g);
}

// ---------- one person ----------
people.make = function (o) {
  const body = people.body[o.body], head = people.head[o.head], bi = body.info, hi = head.info, base = BASE_H[bi.woman ? 'woman' : 'man'], H = o.h || base, s = H / base;
  const g = new T.Group(), root = new T.Group(), B = {}; g.add(root);
  const bones = body.joints.map((j) => { const b = new T.Bone(); b.name = j.name; b.position.copy(j.p).multiplyScalar(s); b.quaternion.copy(j.q); B[j.name] = b; return b; });
  body.joints.forEach((j, i) => (j.up < 0 ? root : bones[j.up]).add(bones[i]));
  const S = new T.Matrix4().makeScale(s, s, s), skel = new T.Skeleton(bones, body.ibm.map((m) => S.clone().multiply(m)));
  const sphere = new T.Sphere(new T.Vector3(0, H * 0.5, 0), H * 0.95), all = [];      // big enough for any pose, so a dive never blinks out
  const add = (geo, mat, cast) => { const m = new T.SkinnedMesh(geo, mat); m.bind(skel, IDENT); m.boundingSphere = sphere; m.castShadow = cast; m.receiveShadow = true; m.userData.cast = cast; g.add(m); all.push(m); return m; };
  const tone = o.tone == null ? 1 : o.tone, one = () => new T.Vector3(1, 1, 1), line = o.hat ? hatLine(body, head, o.hat) : null;
  const th = hi.throat || hi.tone, flat = { value: new T.Color(th[0] / 255, th[1] / 255, th[2] / 255).convertSRGBToLinear() };
  const wear = { value: new T.Vector3(1, o.dust == null ? 0.6 : o.dust, ((o.seed || 1) * 0.37) % 1) }, u = { top: { value: one() }, bot: { value: one() }, skin: { value: new T.Vector3(tone, tone, tone) }, wear, flat };
  // hands take the head's skin: the body's own came from another face
  const uB = { top: { value: o.a ? dye(o.a) : one() }, bot: { value: o.b ? dye(o.b) : one() }, skin: { value: new T.Vector3(tone * hi.tone[0] / bi.tone[0], tone * hi.tone[1] / bi.tone[1], tone * hi.tone[2] / bi.tone[2]) }, wear, flat };
  const mats = [shade(new T.MeshStandardMaterial({ map: body.map, normalMap: body.nrm, metalness: 0 }), uB), shade(new T.MeshStandardMaterial({ map: head.map, normalMap: head.nrm, metalness: 0 }), u)];
  const lods = [[add(body.geo.Body, mats[0], true), add(head.geo.Head, mats[1], true)], [add(body.geo.LOD1, mats[0], true), add(head.geo.LOD1, mats[1], true)], [add(body.geo.LOD2, mats[0], true), add(head.geo.LOD2, mats[1], true)]];
  if (body.geo.Collar) { const c = add(collar(body, hi.uS || 1), mats[1], false); for (const l of lods) l.push(c); }
  if (head.geo.Hair) { mats.push(shadeHair(new T.MeshStandardMaterial({ map: head.map, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.72, metalness: 0 }), { hat: { value: new T.Vector4(line ? line[0] : 9, line ? line[1] : 0, 0, 0) } })); const hm = add(head.geo.Hair, mats[2], false); for (const l of lods) l.push(hm); }
  // what is made here: the big things are seen from far off, the small only close by
  const big = [], small = [], own = [];
  if (o.hat) big.push(...hat(body, head, o.hat)); if (o.mask) big.push(...bandana(body, head, o.mask)); if (o.skirt) big.push(...skirt(body, o.skirt, o.seed || 1));
  if (o.kerchief && !o.mask) small.push(...kerchief(body, head, o.kerchief)); let gunAt = null; if (o.belt) { const L = gunBelt(body, o.belt === 1 ? {} : o.belt); gunAt = L.gun; small.push(...L); } if (o.star) small.push(...star(body));
  if (big.length) { const gg = MK.join(big); own.push(gg); const m = add(gg, gearMaterial(), true); for (const l of lods) l.push(m); }
  if (small.length) { const gg = MK.join(small); own.push(gg); const m = add(gg, gearMaterial(), true); lods[0].push(m); lods[1].push(m); }
  const rig = { g, root, B, mesh: lods[0][0], H, s, real: true, hipY: bi.hipY * s, thigh: bi.thigh * s, shin: bi.shin * s, cur: {}, body: bi, head: hi, u, level: -1, look: o };
  rig.eyeY = (body.at.head.y + hi.eyes[1]) * s; rig.eyeZ = hi.eyes[2] * s;         // how high the eyes are when standing, and how far in front of the neck
  rig.hand = (left) => { const h = left ? B.haL : B.haR; if (!h.grip) { h.grip = new T.Object3D(); h.grip.position.set((left ? -0.0126 : 0.0126) * H, -0.0378 * H, -0.0046 * H); h.add(h.grip); } return h.grip; };
  // fingers: curl is [thumb, index, middle, ring, little], 0 as modelled (a relaxed hand) to 1 closed
  const rest = {}; for (const j of body.joints) if (/^[timrp][123][LR]$/.test(j.name)) rest[j.name] = j.q;
  rig.curl = (left, c) => { const S2 = left ? 'L' : 'R'; for (let f = 0; f < 5; f++) { const v = c[f] || 0; for (let k = 1; k <= 3; k++) { const n = FING[f] + k + S2, b = B[n]; if (!b) continue; b.quaternion.copy(rest[n]).multiply(QX.setFromAxisAngle(XA, v * (f === 0 ? [0.35, 0.55, 0.7][k - 1] : [1.25, 1.45, 0.95][k - 1]))); } } };
  // the revolver in the holster rides on the hips; folk.js takes it out when the gun is in the hand
  let inHolster = null; if (gunAt) { inHolster = new T.Mesh(LS.arms.geo('revolver'), LS.arms.mat()); inHolster.castShadow = false; const hp = body.at.hips; inHolster.position.set((gunAt[0] - hp.x) * s, (gunAt[1] - hp.y) * s, (gunAt[2] - hp.z) * s); inHolster.rotation.set(Math.PI / 2 + 0.21, 0, 0); inHolster.scale.setScalar(s); B.hips.add(inHolster); }
  rig.holstered = (on) => { rig.sheathed = on; if (inHolster) inHolster.visible = on && rig.level < 2; };
  rig.lod = (n) => { if (n === rig.level) return; rig.level = n; for (const m of all) m.visible = false; for (const m of lods[n]) m.visible = true; if (inHolster) inHolster.visible = rig.sheathed && n < 2; };
  rig.shadow = (on) => { if (on === rig.casts) return; rig.casts = on; for (const m of all) m.castShadow = on && m.userData.cast; };
  rig.dispose = () => { for (const m of mats) m.dispose(); for (const q of own) q.dispose(); skel.dispose(); };
  rig.sheathed = true; rig.lod(0); rig.shadow(true);
  return rig;
};

// ---------- a person from the game's own words for one ----------
people.person = function (o) {
  const r = LS.rand((o.seed || 1) * 7919 + 13), pk = (a) => a[Math.floor(r() * a.length)], woman = !!o.woman, gang = o.team === 'gang';
  // the nth townsman or townswoman (life.js counts them) gets the nth body and face, so a street has no twins; the gang's are by chance
  const bodies = woman ? TOWN_F : gang ? GANG_M : TOWN_M, heads = woman ? POOL_F : POOL_M, nth = o.nth;
  const bk = o.body || (nth != null ? bodies[nth % bodies.length] : pk(bodies)), hk = o.head || (nth != null ? heads[(nth * 3 + 1) % heads.length] : pk(heads)), bd = BODY[bk];
  const H = o.h || (woman ? 1.62 + r() * 0.08 : 1.73 + r() * 0.12);
  // a look's own colours go where the body has that kind of cloth; the rest are drawn from what such cloth came in
  const want = { shirt: o.shirt, check: o.shirt, dress: o.shirt, vest: o.vest, coat: o.vest, dark: o.vest, pants: o.pants, denim: o.pants };
  const col = (kind) => (kind ? want[kind] || pk(PAL[gang && (kind === 'shirt' || kind === 'check') ? 'rough' : gang && kind === 'coat' ? 'dark' : kind]) : null), a = col(bd.a), skirtC = bd.skirt ? (r() < 0.5 ? MK.mix(a, '#000000', 0.35) : MK.rgb(pk(PAL.dress))) : null;
  const hatC = o.hat === 0 ? null : o.hat || (woman ? (r() < 0.4 ? pk(PAL.straw) : null) : r() < 0.9 ? pk(PAL.hat) : null);
  const kind = o.hatKind || (woman ? (o.star ? 'cattle' : 'sun') : gang ? pk(['cattle', 'slouch', 'cattle', 'flat']) : bd.tie ? pk(['derby', 'flat', 'cattle']) : pk(['cattle', 'cattle', 'slouch', 'flat']));
  return people.make({ body: bk, head: hk, h: H, a, b: bd.skirt ? '#3a3530' : col(bd.b), seed: o.seed || 1, tone: 0.9 + r() * 0.12, dust: gang ? 0.9 : o.team === 'player' ? 0.6 : 0.35 + r() * 0.4,
    hat: hatC ? { kind, c: hatC, tilt: 0.04 + r() * 0.08, seed: (o.seed || 1) % 7 } : null, mask: o.mask || null, star: o.star ? 1 : 0, belt: o.holster || gang || o.star ? 1 : 0, skirt: skirtC,
    kerchief: o.kerchief != null ? o.kerchief : !woman && !bd.tie && r() < (gang ? 0.6 : 0.4) ? pk(PAL.kerchief) : null });
};
})();
