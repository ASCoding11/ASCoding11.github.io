/*
 * Longspur: the horse. One sculpted horse (assets/horse/horse.glb, built by tools/horse from an openly licensed model:
 * see CREDITS.md) stands in for the code-made horse in animals.js whenever its file has loaded; if it has not, the old
 * horse is used, so the game never waits on it.
 *
 *   LS.horse.load()        fetches the file (started as soon as the quality is known)
 *   LS.horse.adopt(A)      after LS.makeAnimals: A.Rig('horse_<coat>' | 'mustang_<coat>') now gives a HorseRig
 *
 * A HorseRig has what animals.js's Rig has (g, mesh, B, M.hit, size, phase, s, update(dt, s), dispose()) and more:
 * seat (where a rider sits), ride (where their ankles go), hold (where the rein hand goes, when it wears tack), rider
 * (set by folk.js while someone is in the saddle), lod(n) and hitShapes(). Sizes are metres and size is 1: the horse
 * stands 1.66 m at the withers. It faces +z, its left is +x. Its saddle and bridle are made by tack.js.
 *
 * The coat is one set of pictures coloured here: detail.r how light the hair is against a plain coat, detail.g its
 * roughness, detail.b the white the source had painted down the face; masks.r bare skin, masks.g hoof, masks.b eye
 * (1) or the tail's dock, coloured as the long hair is (0.5).
 * Every coat is a few colours and markings (COATS); white socks and stars are drawn from where a point is on the horse
 * at rest, so each coat has its own. Mane, forelock, eyelashes and tail are cards carrying a picture of strands.
 * The eyes blink: the file says how far each point of a lid turns when its eye shuts (see LID below).
 *
 * It moves on a real horse's joints (shoulder blade, shoulder, elbow, knee, fetlock; hip, stifle, hock, fetlock) in four
 * gaits with their true footfalls: the four-beat walk, the two-beat trot, the three-beat canter and the four-beat gallop.
 * Each hoof is placed on the ground and the leg solved up from it, so hooves do not slide. A soft dark under each hoof
 * and under the belly (shadeMesh) sets it on the ground.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, gfx = LS.gfx, { clamp, lerp, smooth } = LS, PI = Math.PI, TAU = PI * 2;
const horse = LS.horse = { ready: false }, VERSION = '2';
horse.dir = document.currentScript ? document.currentScript.src.replace(/js\/[^/]*$/, '') + 'assets/horse/' : 'assets/horse/';
const IDENT = new T.Matrix4(), V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3(), M1 = new T.Matrix4();
const ease = (a, b, k) => a + (b - a) * k, hex = (c) => { const a = MK.rgb(c); return new T.Vector3(a[0], a[1], a[2]); };

// ---------- the coats ----------
// coat: the body; belly: under it and inside the legs; top: along the back; point + pointK: the darker legs, muzzle and
// ear tips of a bay or a grey; mane: the long hair; sock: how high each white sock comes (metres; front left, front
// right, hind left, hind right); blaze 1: the white the source model has painted down its face; star: the size of a
// white star between the eyes; dapple: pale rings on the body. blanket + blanket2: the saddle blanket's stripes.
const COATS = horse.COATS = {
  bay: { coat: '#7b4424', belly: '#8d5630', top: '#5c3219', point: '#15110f', pointK: 1, mane: '#16110e', sock: [0, 0, 0.2, 0], star: 0.034, blanket: '#8f2f25', blanket2: '#2b2f3a' },
  chestnut: { coat: '#96542a', belly: '#a8683c', top: '#7f431e', point: '#7a421f', pointK: 0.35, mane: '#6f3e20', sock: [0.24, 0.2, 0.34, 0.37], blaze: 1, blanket: '#31506b', blanket2: '#d8cfb8' },
  black: { coat: '#221d1a', belly: '#2c2622', top: '#181413', point: '#0e0c0b', pointK: 1, mane: '#0c0a09', sock: [0, 0, 0, 0], blanket: '#a8792e', blanket2: '#3a2417' },
  palomino: { coat: '#c9995a', belly: '#d8b078', top: '#b78646', point: '#b98a50', pointK: 0.3, mane: '#e4d8c0', sock: [0.14, 0, 0.26, 0.22], star: 0.05, stripe: 1, blanket: '#4a5b3f', blanket2: '#d8cfb8' },
  grey: { coat: '#aaa49b', belly: '#c4beb4', top: '#8d8780', point: '#3f3b38', pointK: 0.85, mane: '#cfcac0', sock: [0, 0, 0, 0], dapple: 1, skin: '#2e2a28', blanket: '#6b2f3a', blanket2: '#1f1c1a' }
};

// ---------- loading ----------
function template(g) {
  const t = { geo: {} }; let sk = null;
  g.scene.traverse((o) => {
    if (o.userData && o.userData.withers) t.info = o.userData;
    if (!o.isSkinnedMesh) return;
    t.geo[String(o.name).replace(/_\d+$/, '')] = o.geometry; sk = sk || o.skeleton; const m = o.material;
    if (m.name === 'Hair') t.hair = m.map; else if (m.map) { t.detail = m.map; t.normal = m.normalMap; t.masks = m.emissiveMap; }
  });
  // these pictures are numbers, not colours: nothing may brighten or darken them on the way in
  for (const k of ['detail', 'masks', 'hair']) { const x = t[k]; x.colorSpace = T.NoColorSpace; x.needsUpdate = true; }
  const low = gfx.Q && gfx.Q.name === 'low'; t.detail.anisotropy = low ? 2 : 8; t.normal.anisotropy = low ? 1 : 4; t.hair.anisotropy = low ? 1 : 4;
  const bones = sk.bones; t.names = bones.map((b) => b.name); t.up = bones.map((b) => bones.indexOf(b.parent)); t.local = bones.map((b) => b.position.clone()); t.ibm = sk.boneInverses.map((m) => m.clone());
  t.bi = {}; t.names.forEach((n, i) => { t.bi[n] = i; });
  t.at = {}; t.names.forEach((n, i) => { const p = t.local[i].clone(); if (t.up[i] >= 0) p.add(t.at[t.names[t.up[i]]]); t.at[n] = p; });      // every joint with the horse standing at rest
  t.tris = t.geo.Body.index.count / 3;
  return t;
}
let loading = null;
horse.load = function () {
  if (loading) return loading;
  if (!T.GLTFLoader || !window.MeshoptDecoder) return (loading = Promise.reject(new Error('the model loader did not load')));
  const q = gfx.Q && gfx.Q.name, lite = q === 'low' || LS.COARSE; horse.small = !!lite;           // phones and the Low setting take the half-size pictures
  loading = Promise.resolve(window.MeshoptDecoder.ready).then(() => new Promise((res, rej) => { const l = new T.GLTFLoader(); l.setMeshoptDecoder(window.MeshoptDecoder); l.load(horse.dir + 'horse' + (lite ? '_s' : '') + '.glb?v=' + VERSION, res, undefined, () => rej(new Error('could not load the horse'))); }))
    .then((g) => { horse.tpl = template(g); horse.ready = true; });
  return loading;
};
LS.system({ name: 'horse', order: 1.6, init() { horse.load().catch(() => {}); } });
// A.Rig hands out the new horse for a horse's id once the file is here
horse.adopt = function (A) {
  if (A.Rig.horse) return; const Old = A.Rig;
  A.Rig = function (id, low) { return horse.ready && /^(horse|mustang)_/.test(id) && COATS[id.replace(/^[a-z]+_/, '')] ? new HorseRig(id, low) : new Old(id, low); }; A.Rig.horse = true; horse.A = A;
};

// ---------- the eyelids ----------
// The model says how far each point of a lid turns when its eye shuts (tools/horse/head.py); the points turn about the
// line through the middle of the eye, so a lid slides over the ball instead of cutting through it. hsLid(p, 1.0, turn)
// moves a point and hsLid(n, 0.0, turn) a direction; `turn` is the angle for the eye fully shut, uBlink how shut it is.
const LID = ['uniform float uBlink; uniform vec3 uLidC[2], uLidA[2];',
  'vec3 hsLid(vec3 p, float at, float turn) { float th = turn * uBlink; if (abs(th) < 1e-5) return p;',
  '  vec3 ax = position.x < 0.0 ? uLidA[1] : uLidA[0], c = (position.x < 0.0 ? uLidC[1] : uLidC[0]) * at, q = p - c; float cs = cos(th), sn = sin(th);',
  '  return c + q * cs + cross(ax, q) * sn + ax * dot(ax, q) * (1.0 - cs); }'].join('\n') + '\n';
function lidUniforms(t) {
  if (!t.lids) { const l = t.info.lids || [{ c: [0, 0, 0], axis: [0, 0, 1] }, { c: [0, 0, 0], axis: [0, 0, 1] }], v = (a) => new T.Vector3().fromArray(a); t.lids = { uLidC: { value: l.map((e) => v(e.c)) }, uLidA: { value: l.map((e) => v(e.axis)) } }; t.lidTurn = (t.info.lid || [1.5, 0.5]).map((x) => x.toFixed(3)); }
  return t.lids;
}

// ---------- how the coat is shaded ----------
// Each horse has its own copy, because its eyes blink by themselves (uBlink); the copies of one coat share the rest.
const coatU = {};
function coatMaterial(name) {
  const c = COATS[name], t = horse.tpl, at = t.at, u = Object.assign({ uBlink: { value: 0 } }, lidUniforms(t), coatU[name] || (coatU[name] = {
    uMasks: { value: t.masks }, uGrain: { value: gfx.noise }, uCoat: { value: hex(c.coat) }, uBelly: { value: hex(c.belly) }, uTop: { value: hex(c.top) }, uPoint: { value: hex(c.point) }, uSkinC: { value: hex(c.skin || '#3a3230') }, uMane: { value: hex(c.mane) },
    uSock: { value: new T.Vector4(c.sock[0], c.sock[1], c.sock[2], c.sock[3]) }, uMark: { value: new T.Vector4(c.blaze || 0, c.star || 0, c.stripe || 0, c.dapple || 0) }, uPointK: { value: c.pointK || 0 },
    // the forehead (between and a little above the eyes) and the muzzle, which markings and dark points are measured from
    uBrow: { value: new T.Vector3().fromArray(t.info.brow) }, uMuz: { value: new T.Vector3().fromArray(t.info.muzzle) }, uEar: { value: new T.Vector3(0, t.info.height, at.earL.z + 0.03) }
  }));
  const m = new T.MeshStandardMaterial({ map: t.detail, normalMap: t.normal, metalness: 0, roughness: 0.6, envMap: gfx.env || null, envMapIntensity: 0.28 }); m.normalScale.set(0.9, 0.9); m.userData.u = u;
  m.onBeforeCompile = function (s) {
    const q = m.userData.u, A = horse.A && horse.A.U; for (const k in q) s.uniforms[k] = q[k]; s.uniforms.uSkyC = LS.U.uSkyC; s.uniforms.uThermal = A ? A.uThermal : { value: 0 }; s.uniforms.uFill = A ? A.uFill : { value: new T.Vector3() };
    const turn = '_mat.x * ' + t.lidTurn[0] + ' - _mat.y * ' + t.lidTurn[1];                   // upper lids come down, lower lids rise a little
    s.vertexShader = 'attribute vec4 _mat; varying vec3 vRest;\n' + LID + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = hsLid(objectNormal, 0.0, ' + turn + ');')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; transformed = hsLid(transformed, 1.0, ' + turn + ');');
    s.fragmentShader = ['uniform sampler2D uMasks, uGrain; uniform vec3 uCoat, uBelly, uTop, uPoint, uSkinC, uMane, uBrow, uMuz, uEar, uSkyC, uFill; uniform vec4 uSock, uMark; uniform float uPointK, uThermal; varying vec3 vRest;',
      'float hsHoof = 0.0, hsEye = 0.0, hsSkin = 0.0, hsGloss = 0.0, hsDet = 1.0;'].join('\n') + '\n' + s.fragmentShader
      .replace('#include <map_fragment>', [
        '{ vec4 d = texture2D(map, vMapUv), mk = texture2D(uMasks, vMapUv); vec3 rp = vRest; float det = d.r * 2.0;',
        '  vec4 g1 = texture2D(uGrain, rp.zy * 1.7 + rp.x * vec2(0.9, 0.5)), g2 = texture2D(uGrain, rp.zy * 9.0 + rp.x * vec2(4.0, 2.0));',
        '  float n = g1.r - 0.5, fine = g2.g - 0.5; hsSkin = mk.r; hsHoof = mk.g; hsEye = smoothstep(0.75, 0.95, mk.b); hsGloss = d.g; hsDet = det; float dock = step(0.25, mk.b) * (1.0 - hsEye);',
        // the body: darker along the back, paler under the belly and between the legs
        '  vec3 coat = mix(uBelly, uCoat, smoothstep(0.85, 1.2, rp.y + n * 0.2)); coat = mix(coat, uTop, smoothstep(1.3, 1.62, rp.y + n * 0.15) * (1.0 - smoothstep(0.25, 0.7, rp.z)) * 0.7);',
        '  coat = mix(coat, uBelly, (1.0 - smoothstep(0.02, 0.1, abs(rp.x))) * (1.0 - smoothstep(0.75, 1.05, rp.y)) * 0.6);',
        // dapples: pale rings over the barrel and quarters of a grey
        '  { vec4 g3 = texture2D(uGrain, rp.zy * 3.1 + rp.x * 0.4 + 0.37); float ring = smoothstep(0.42, 0.62, g3.b) * (1.0 - smoothstep(0.62, 0.86, g3.b)); float where = smoothstep(0.8, 1.05, rp.y) * (1.0 - smoothstep(0.45, 0.8, rp.z));',
        '    coat *= 1.0 + uMark.w * where * (ring * 0.34 - 0.13); }',
        // points: black (or darker) legs, muzzle and ear tips
        '  float leg = 1.0 - smoothstep(0.46, 0.92, rp.y + n * 0.22); float muz = 1.0 - smoothstep(0.1, 0.24, distance(rp, uMuz) + n * 0.05); float ear = smoothstep(-0.07, -0.01, rp.y - uEar.y) * step(uEar.z - 0.12, rp.z);',
        '  coat = mix(coat, uPoint, clamp(max(leg, max(muz * 0.8, ear * 0.8)) * uPointK, 0.0, 1.0));',
        // white: socks by how high they come on each leg, the painted blaze, a star, a stripe down the nose
        '  float sh = rp.z > -0.35 ? (rp.x > 0.0 ? uSock.x : uSock.y) : (rp.x > 0.0 ? uSock.z : uSock.w); float sock = step(0.001, sh) * (1.0 - smoothstep(sh - 0.02, sh + 0.025, rp.y + n * 0.09 + fine * 0.03));',
        '  float head = step(1.25, rp.y) * step(0.45, rp.z); vec3 fp = rp - uBrow; float face = d.b * uMark.x;',
        '  vec3 ax = normalize(uMuz - uBrow); float al = dot(fp, ax);',
        // a star is never round: a ragged diamond, longer down the face than across it
        '  { vec2 sp = vec2(fp.x * 1.2, al * 0.78); float sd = mix(length(sp), abs(sp.x) + abs(sp.y), 0.6) + (g2.r - 0.5) * 0.016 + (texture2D(uGrain, rp.xy * 5.3 + 0.21).b - 0.5) * 0.026;',
        '    face = max(face, step(0.001, uMark.y) * (1.0 - smoothstep(uMark.y * 0.82, uMark.y * 1.06, sd)) * step(abs(dot(fp, vec3(0.0, ax.z, -ax.y))), 0.08)); }',
        '  float pinkK = face; { float w = 0.012 + 0.012 * sin(al * 23.0) + 0.02 * smoothstep(0.3, 0.45, al); float on = uMark.z * step(0.0, al) * step(al, 0.52) * step(0.0, dot(vRest - uBrow, vec3(0.0, 0.6, 0.8)) + 0.2), sx = abs(rp.x) + n * 0.012;',
        '    face = max(face, on * (1.0 - smoothstep(w, w + 0.01, sx))); pinkK = max(face, on * (1.0 - smoothstep(w - 0.01, w + 0.045, sx + fine * 0.03))); }',
        '  float white = max(sock, face * head); vec3 col = mix(coat, vec3(0.66, 0.64, 0.6), white) * det * (0.93 + 0.16 * fine);',
        // bare skin: dark, pink where the hair over it is white, and near black where the paint is darkest (inside the
        // nostrils and mouth, the line of the lips, the edges of the eyelids)
        '  vec3 skin = mix(uSkinC, vec3(0.6, 0.36, 0.33), max(white, pinkK) * head * 0.85) * (0.55 + 0.45 * det) * smoothstep(0.0, 0.7, det); col = mix(col, skin, hsSkin);',
        // horn: dark, pale under a white sock, with the fine upright grain a hoof wall has
        '  vec3 horn = mix(vec3(0.055, 0.047, 0.04), vec3(0.5, 0.42, 0.31), step(0.001, sh) * 0.9) * (0.72 + 0.5 * texture2D(uGrain, vec2(rp.x * 14.0 + rp.z * 14.0, rp.y * 1.5)).r) * (0.8 + 0.2 * det);',
        '  col = mix(col, horn, hsHoof); col = mix(col, uMane * (0.55 + 0.5 * det), dock); col = mix(col, vec3(0.034, 0.015, 0.007) * det, hsEye);',
        '  diffuseColor.rgb = col; }'].join('\n'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(mix(clamp(hsGloss * 0.85 + 0.2, 0.36, 0.9), 0.78, hsSkin), 0.42, hsHoof), 0.07, hsEye);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = mix(mix(0.55, 1.0, hsHoof), 0.35, hsEye); material.specularColor *= 1.0 - hsSkin * (0.6 + 0.36 * (1.0 - smoothstep(0.25, 0.6, hsDet)));')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectSpecular *= 1.0 - 0.72 * hsEye;')
      .replace('#include <lights_fragment_begin>', [
        '#include <lights_fragment_begin>',
        // a short coat has a soft sheen where it turns from the eye, in the colour of the sky. An eye is a dark wet mirror:
        // it holds the sky above the skyline and the darker ground below it, more strongly toward its edge
        '{ float nv = clamp(dot(normal, geometryViewDir), 0.0, 1.0); float skyK = 0.4 + 0.6 * clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)) * 0.5 + 0.5, 0.0, 1.0);',
        '  vec3 rw = normalize((vec4(reflect(-geometryViewDir, normal), 0.0) * viewMatrix).xyz);',
        '  float mir = (0.10 + 0.5 * pow(1.0 - nv, 4.0)) * (0.14 + 0.86 * smoothstep(-0.05, 0.08, rw.y)) * (1.0 - 0.4 * smoothstep(0.3, 0.95, rw.y));',
        '  reflectedLight.indirectSpecular += uSkyC * (skyK * pow(1.0 - nv, 3.0) * smoothstep(0.0, 0.4, nv) * 0.13 * (1.0 - hsEye) + hsEye * mir); }'].join('\n'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uFill * (0.7 + 0.3 * normal.y);')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (uThermal > .5) { float h = .72 + .28 * clamp(dot(normalize(vViewPosition), normal), 0., 1.); float dd = exp(-length(vViewPosition) * .0011); gl_FragColor.rgb = mix(vec3(.2), mix(vec3(1., .62, .2), vec3(1., .97, .85), h * h), h * dd); }');
  };
  m.customProgramCacheKey = () => 'ls-horse3';
  return gfx.lit(m);
}
// Long hair: cards lit as one soft mass (their normals point out from the neck and dock), no shadow cast. Each horse has
// its own copy, because the wind in it is the horse's own speed (uGo: how fast 0..1, time).
function hairMaterial(name) {
  const c = COATS[name], t = horse.tpl, u = Object.assign({ uHair: { value: hex(c.mane) }, uGo: { value: new T.Vector2(0, 0) }, uBlink: { value: 0 } }, lidUniforms(t));
  const m = new T.MeshStandardMaterial({ map: t.hair, alphaTest: 0.34, side: T.DoubleSide, roughness: 0.86, metalness: 0 }); m.userData.u = u;
  m.onBeforeCompile = function (s) {
    for (const k in m.userData.u) s.uniforms[k] = m.userData.u[k];
    s.vertexShader = 'attribute vec4 _mat; uniform vec2 uGo; varying vec4 vMat;\n' + LID + s.vertexShader.replace('#include <begin_vertex>', ['#include <begin_vertex>',
      // (an eyelash is marked by a kind of 0.5, and keeps its lid's turn where a lock keeps its random number)
      ' transformed = hsLid(transformed, 1.0, (1.0 - abs(_mat.z * 2.0 - 1.0)) * _mat.y * ' + t.lidTurn[0] + ');',
      ' vMat = _mat; { float sw = _mat.x, ph = _mat.y * 6.283, mane = 1.0 - _mat.z;',
      '   transformed.z -= sw * uGo.x * mane * (0.12 + 0.05 * sin(uGo.y * 11.0 + ph + position.z * 7.0)); transformed.y += sw * uGo.x * mane * (0.075 + 0.03 * sin(uGo.y * 13.0 + ph * 2.0));',
      '   transformed.x += sw * (0.004 + 0.03 * uGo.x) * sin(uGo.y * (1.6 + 7.0 * uGo.x) + ph * 3.0 + position.y * 5.0); }'].join('\n'));
    s.fragmentShader = 'uniform vec3 uHair; varying vec4 vMat;\n' + s.fragmentShader
      // (eyelashes are dark whatever the mane: white ones on a palomino or a grey showed as white flecks at the eye)
      .replace('#include <map_fragment>', '#include <map_fragment>\n float hsStrand = sampledDiffuseColor.r; diffuseColor.rgb = mix(uHair, vec3(0.03, 0.025, 0.02) + uHair * 0.06, 1.0 - abs(vMat.z * 2.0 - 1.0)) * (0.42 + 0.95 * hsStrand) * vMat.w * (1.0 + 0.25 * vMat.x);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.07; material.specularF90 = 0.03;')
      // the shine of hair runs in a band across the strands, not in a spot: worked out from which way the strands lie on
      // the card (the way the picture's v grows), brighter on the lighter strands, and only where the sun reaches
      .replace('#include <lights_fragment_begin>', ['#include <lights_fragment_begin>', '#if NUM_DIR_LIGHTS > 0',
        '{ vec3 q0 = dFdx(vViewPosition), q1 = dFdy(vViewPosition); vec2 s0 = dFdx(vMapUv), s1 = dFdy(vMapUv); vec3 along = normalize(q1 * s0.x - q0 * s1.x + vec3(1e-7));',
        '  float th = dot(along, normalize(directionalLights[0].direction + geometryViewDir)), band = pow(max(0.0, 1.0 - th * th), 44.0);',
        '  float sun = dot(reflectedLight.directDiffuse, vec3(0.3333)) / max(dot(diffuseColor.rgb, vec3(0.3333)), 1e-4);',
        // (not on a card seen edge on, where the whole lock would light up at once: the forelock from the side)
        '  band *= smoothstep(0.12, 0.5, abs(dot(normal, geometryViewDir)));',
        '  reflectedLight.directSpecular += mix(vec3(1.0), normalize(uHair + 0.02) * 1.5, 0.45) * (sun * band * hsStrand * hsStrand * 0.055) * abs(vMat.z * 2.0 - 1.0); }', '#endif'].join('\n'));
  };
  m.customProgramCacheKey = () => 'ls-horsehair5';
  return gfx.lit(m);
}

// ---------- the gaits ----------
// p: when in the stride each hoof lands [front left, front right, hind left, hind right]; d: how much of the stride it stays down.
// bob: how far the body rises and falls, how many times a stride, and when it is lowest; rock: how far it pitches (canter and gallop).
// lift: how high a hoof is carried; fold: how far the knee folds; brk: how far the heel lifts as the hoof rolls over its toe to leave the ground.
const GAIT = [
  { name: 'walk', p: [0.25, 0.75, 0, 0.5], d: 0.62, bob: 0.011, n: 2, low: 0.14, rock: 0.006, lift: 0.085, fold: 0.75, brk: 0.8 },
  { name: 'trot', p: [0, 0.5, 0.5, 0], d: 0.4, bob: 0.034, n: 2, low: 0.2, rock: 0, lift: 0.14, fold: 1.05, brk: 0.9 },
  { name: 'canter', p: [0.6, 0.3, 0.3, 0], d: 0.34, bob: 0.05, n: 1, low: 0.42, rock: 0.07, lift: 0.19, fold: 1.25, brk: 1.0 },
  { name: 'gallop', p: [0.52, 0.4, 0.1, 0], d: 0.24, bob: 0.055, n: 1, low: 0.4, rock: 0.05, lift: 0.23, fold: 1.5, brk: 1.05 }
];
const SPEEDS = [0, 1.75, 4.4, 8, 13.4], STRIDE = [1.3, 1.85, 2.9, 4.2, 6.3], CUT = [3.0, 6.2, 10.5];     // metres a second, metres a stride, and where one gait gives way to the next (folk.js changes pace at the same speeds)
const strideAt = (v) => { for (let i = 1; i < SPEEDS.length; i++) if (v <= SPEEDS[i]) return lerp(STRIDE[i - 1], STRIDE[i], (v - SPEEDS[i - 1]) / (SPEEDS[i] - SPEEDS[i - 1])); return STRIDE[4] + (v - SPEEDS[4]) * 0.3; };
// in the horse's own upright plane: [y, z] turned by a (the way a bone's rotation.x turns it)
const rotY = (a, y, z) => y * Math.cos(a) - z * Math.sin(a), rotZ = (a, y, z) => y * Math.sin(a) + z * Math.cos(a), ang = (y, z) => Math.atan2(z, y);
const wrapA = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };

// ---- the dark on the ground under each hoof and under the belly. The sun's shadow is too coarse to draw a leg, so
// without this a standing horse looks as if it floats. One flat mesh of five soft-edged squares, moved every frame.
// (The picture is drawn in bright light and toned down afterwards, so the dark has to be strong to show at all.)
let shadeMat = null;
function shadeMesh(sphere) {
  shadeMat = shadeMat || new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide,
    vertexShader: 'attribute float k; varying vec2 vU; varying float vK; void main() { vU = uv * 2.0 - 1.0; vK = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vU; varying float vK; void main() { float a = max(0.0, 1.0 - dot(vU, vU)); gl_FragColor = vec4(0.03, 0.022, 0.016, vK * a * a); }' });
  const g = new T.BufferGeometry(), uv = [], ix = []; for (let q = 0; q < 5; q++) { uv.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(q * 4, q * 4 + 2, q * 4 + 1, q * 4, q * 4 + 3, q * 4 + 2); }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(60), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('k', new T.BufferAttribute(new Float32Array(20), 1)); g.setIndex(ix); g.boundingSphere = sphere;
  const m = new T.Mesh(g, shadeMat); m.renderOrder = 2; return m;
}
function shadeSet(m, q, cx, cz, rx, rz, k) { const P = m.geometry.attributes.position.array, K = m.geometry.attributes.k.array, o = q * 12, y = 0.014 + q * 0.0012; P[o] = cx - rx; P[o + 1] = y; P[o + 2] = cz - rz; P[o + 3] = cx + rx; P[o + 4] = y; P[o + 5] = cz - rz; P[o + 6] = cx + rx; P[o + 7] = y; P[o + 8] = cz + rz; P[o + 9] = cx - rx; P[o + 10] = y; P[o + 11] = cz + rz; K[q * 4] = K[q * 4 + 1] = K[q * 4 + 2] = K[q * 4 + 3] = k; }

class HorseRig {
  constructor(id, low) {
    const t = horse.tpl, coat = id.replace(/^[a-z]+_/, ''), I = t.info; this.id = id; this.coat = coat; this.tack = /^horse_/.test(id); this.size = 1; this.real = true; this.low = !!low;
    this.g = new T.Group(); this.g.rotation.order = 'YXZ'; const B = this.B = {};
    const bones = t.names.map((n, i) => { const b = new T.Bone(); b.name = n; b.position.copy(t.local[i]); B[n] = b; return b; }), ibm = t.ibm.map((m) => m.clone()); t.up.forEach((p, i) => { if (p >= 0) bones[p].add(bones[i]); else this.g.add(bones[i]); });
    // (a saddled horse has joints of its own for what hangs from the saddle: tack.js)
    if (this.tack && horse.tack) { const own = {}; for (const e of horse.tack.bones(t)) { const b = new T.Bone(), pa = t.at[e.parent] || own[e.parent]; own[e.name] = { x: e.pos[0], y: e.pos[1], z: e.pos[2] }; b.name = e.name; b.position.set(e.pos[0] - pa.x, e.pos[1] - pa.y, e.pos[2] - pa.z); B[e.parent].add(b); B[e.name] = b; bones.push(b); ibm.push(new T.Matrix4().makeTranslation(-e.pos[0], -e.pos[1], -e.pos[2])); } }
    const skel = this.skel = new T.Skeleton(bones, ibm), sphere = new T.Sphere(new T.Vector3(0, 1.0, 0), 2.1), all = this.all = [];
    const add = (geo, mat, cast) => { const m = new T.SkinnedMesh(geo, mat); m.bind(skel, IDENT); m.boundingSphere = sphere; m.castShadow = cast; m.receiveShadow = true; m.userData.cast = cast; this.g.add(m); all.push(m); return m; };
    const cm = this.coatMat = coatMaterial(coat); this.hairMat = hairMaterial(coat); this.wink = 1.5 + Math.random() * 4;
    this.lods = [[add(t.geo.Body, cm, true)], [add(t.geo.LOD1, cm, true)], [add(t.geo.LOD2, cm, true)]]; this.mesh = this.lods[0][0];
    const hm = add(t.geo.Hair, this.hairMat, false); for (const l of this.lods) l.push(hm);
    this.shade = shadeMesh(sphere); this.g.add(this.shade); all.push(this.shade); this.lods[0].push(this.shade); this.lods[1].push(this.shade);
    // where a rider sits and where their ankles go; the tack is built round the same numbers
    const back = t.at.back, sz = back.z + 0.04, top = topAt(I, sz); this.seat = new T.Object3D(); this.seat.position.set(0, top + 0.105 - back.y, sz - back.z); B.back.add(this.seat);
    this.ride = { lo: girthHalf(I, sz + 0.2) + 0.085, lz: 0.2, drop: 0.6 };
    if (this.tack && horse.tack) { const tk = horse.tack.make(coat, this); if (tk) { const m = add(tk.geo, tk.mat, true); this.lods[0].push(m); this.lods[1].push(m); if (tk.far) { const f = add(tk.far, tk.mat, true); this.lods[2].push(f); } else this.lods[2].push(m); this.tackOn = tk;
      if (tk.hold) { this.hold = new T.Object3D(); this.hold.position.set(tk.hold[0] - back.x, tk.hold[1] - back.y, tk.hold[2] - back.z); B.back.add(this.hold); } } }
    // hit shapes, as animals.js gives them (model units = metres here)
    const h = t.at.head, n1 = t.at.neck1, ch = t.at.chest, rt = t.at.root;
    this.M = { hit: { vit: [0, ch.y - 0.12, ch.z + 0.1], vr: 0.17, body: [[0, rt.y - 0.02, rt.z + 0.22], [0, ch.y - 0.03, ch.z + 0.05]], br: 0.31, neck: [[0, n1.y + 0.1, n1.z + 0.08], [0, h.y - 0.16, h.z - 0.12]], nr: 0.17, head: [0, h.y - 0.22, h.z + 0.26], hr: 0.17, muz: I.muzzle.slice() },
      J: t.at, height: I.height, len: I.length[1] - I.length[0], graze: 1, tri: t.tris, spec: { name: this.tack ? 'Horse' : 'Mustang', size: 1 } }; this.spec = this.M.spec;
    this.rnd = Math.random() * 100; this.t = this.rnd; this.phase = Math.random(); this.level = -1; this.lead = Math.random() < 0.5 ? 1 : -1;
    this.s = { v: 0, graze: 0, alert: 0, yaw: 0, pitch: 0, fall: 0, side: 1, lie: 0, gait: 0, turn: 0, charge: 0 }; this.c = Object.assign({}, this.s); this.go = 0;
    // ---- what the legs are solved from: each joint at rest, in the upright plane [y, z]
    const P = (n) => [t.at[n].y, t.at[n].z], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = (a) => Math.hypot(a[0], a[1]);
    this.rest = { root: P('root'), loin: sub(P('loin'), P('root')), back: sub(P('back'), P('loin')), chest: sub(P('chest'), P('back')) };
    this.L = [['f', 'L'], ['f', 'R'], ['h', 'L'], ['h', 'R']].map(([w, S]) => {
      if (w === 'f') { const s = P('scap' + S), p = P('hum' + S), e = P('rad' + S), k = P('can' + S), f = P('pas' + S), hh = P('hof' + S);
        return { w, S, sd: S === 'L' ? 1 : -1, b: ['scap', 'hum', 'rad', 'can', 'pas', 'hof'].map((n) => B[n + S]), top: sub(s, P('chest')), dSP: sub(p, s), dPE: sub(e, p), dEK: sub(k, e), dKF: sub(f, k), dFH: sub(hh, f), lh: len(sub(e, p)), H0: hh, toe: [-hh[0], 0.097], p0: B['scap' + S].position.clone(), piv: [(p[0] - s[0]) * 0.4, (p[1] - s[1]) * 0.4], side: Math.sign((f[1] - p[1]) * (e[0] - p[0]) - (f[0] - p[0]) * (e[1] - p[1])) || 1, can: 0, foot: [0, 0], x: t.at['hof' + S].x }; }
      const hp = P('fem' + S), st = P('tib' + S), hk = P('hcn' + S), f = P('hpa' + S), hh = P('hhf' + S);
      return { w, S, sd: S === 'L' ? 1 : -1, b: ['fem', 'tib', 'hcn', 'hpa', 'hhf'].map((n) => B[n + S]), top: sub(hp, P('root')), dHS: sub(st, hp), dSK: sub(hk, st), dKF: sub(f, hk), dFH: sub(hh, f), lf: len(sub(st, hp)), lt: len(sub(hk, st)), H0: hh, toe: [-hh[0], 0.079], side: Math.sign((hk[1] - hp[1]) * (st[0] - hp[0]) - (hk[0] - hp[0]) * (st[1] - hp[1])) || 1, can: 0, foot: [0, 0], x: t.at['hhf' + S].x };
    });
    this.legLen = t.at.radL.y; this.root0 = B.root.position.clone(); this.lod(low ? 1 : 0); this.update(0, this.s);
  }
  lod(n) { if (this.low && n < 1) n = 1; if (n === this.level) return; this.level = n; for (const m of this.all) m.visible = false; for (const m of this.lods[n]) m.visible = true; }
  // a bullet's targets, as folk.js and life.js want them: [x, y, z, r, part]
  hitShapes(out, x, y, z, a) {
    const H = this.M.hit, s = Math.sin(a), c = Math.cos(a), P = (p, r, part) => out.push([x + p[2] * s + p[0] * c, y + p[1], z + p[2] * c - p[0] * s, r, part]);
    P(H.body[0], H.br, 'body'); P(H.body[1], H.br, 'body'); P([0, (H.body[0][1] + H.body[1][1]) / 2, (H.body[0][2] + H.body[1][2]) / 2], H.br, 'body'); P([0, (H.neck[0][1] + H.neck[1][1]) / 2, (H.neck[0][2] + H.neck[1][2]) / 2], H.nr, 'body'); P(H.head, H.hr, 'head'); return out;
  }
  // dt seconds, s: what it is doing (as animals.js: v, graze, alert, yaw, pitch, fall, side, lie, turn); everything eases toward it
  update(dt, s) {
    const c = this.c, B = this.B, R = this.rest, k = 1 - Math.exp(-dt * 7), k2 = 1 - Math.exp(-dt * 3.2); this.t += dt; const t = this.t, v = s.v || 0;
    c.v = v; c.graze = ease(c.graze, s.graze || 0, k2); c.alert = ease(c.alert, s.alert || 0, k); c.yaw = ease(c.yaw, s.yaw || 0, k2); c.turn = ease(c.turn, s.turn || 0, k2); c.lie = ease(c.lie, s.lie || 0, k2);
    const want = v < CUT[0] ? 0 : v < CUT[1] ? 1 : v < CUT[2] ? 2 : 3; c.gait = dt > 0 ? ease(c.gait, want, 1 - Math.exp(-dt * 4.5)) : want;
    const gi = clamp(Math.floor(c.gait), 0, 2), gf = clamp(c.gait - gi, 0, 1), G0 = GAIT[gi], G1 = GAIT[gi + 1], mixG = (key) => lerp(G0[key], G1[key], gf);
    const stride = strideAt(v), move = smooth(0.05, 0.7, v), duty = mixG('d'); if (v > 0.01) this.phase = (this.phase + dt * v / stride) % 1;
    const ph = this.phase, fall = s.fall || 0, up = 1 - smooth(0, 0.5, fall), limp = smooth(0.2, 0.9, fall), run = smooth(5.5, 11, v), gal = smooth(9, 13, v), br = Math.sin(t * 1.5 + this.rnd);
    this.go = ease(this.go, smooth(2.5, 12, v), k2); this.hairMat.userData.u.uGo.value.set(this.go, t);
    // the eyes: a blink every few seconds (shut in a tenth of a second, open again in two), half shut while it lies at
    // rest, and left a little shut once it is down for good
    this.wink -= dt; if (this.wink < -0.34) this.wink = 2 + Math.random() * 5;
    const wk = -this.wink, shut = Math.max(wk <= 0 || limp > 0.5 ? 0 : wk < 0.1 ? smooth(0, 0.1, wk) : 1 - smooth(0.12, 0.34, wk), 0.5 * c.lie * (1 - limp), 0.3 * limp);
    this.coatMat.userData.u.uBlink.value = this.hairMat.userData.u.uBlink.value = shut;
    // ---- where each hoof is in its step (worked out first: the trunk bends to help the legs reach)
    const reach = stride * duty * 0.5 * move, liftH = mixG('lift') * move, fold = mixG('fold') * move, brk = mixG('brk') * move, sink = (0.1 + 0.22 * smooth(2, 10, v));
    for (let i = 0; i < 4; i++) {
      const L = this.L[i], li = this.lead < 0 ? i ^ 1 : i; let o0 = G0.p[li], o1 = G1.p[li]; if (o1 - o0 > 0.5) o1 -= 1; if (o0 - o1 > 0.5) o0 -= 1;
      let p = (ph + 1 - lerp(o0, o1, gf)) % 1; if (p < 0) p += 1; const on = p < duty, u = on ? p / duty : (p - duty) / (1 - duty); L.on = on; L.u = u; L.fz = on ? lerp(reach, -reach, u) : lerp(-reach, reach, u * u * (3 - 2 * u));
    }
    // ---- the trunk: rise and fall, pitch, the back's flex at a gallop
    const n1 = G0.n, n2 = G1.n, bobOf = (G) => -G.bob * Math.cos(TAU * G.n * (ph - G.low)), rockOf = (G) => -G.rock * Math.cos(TAU * (ph - 0.1));
    const bob = lerp(bobOf(G0), bobOf(G1), gf) * move, rock = lerp(rockOf(G0), rockOf(G1), gf) * move, flex = run * 0.07 * Math.sin(TAU * (ph - 0.3)) * move, lieY = c.lie * this.legLen * 0.66;
    const sway = (1 - run) * move * 0.012 * Math.sin(TAU * ph + 1.2);
    const gz = c.graze * (1 - move), rho = (rock + gz * 0.035) * up;
    // the pelvis tucks under as the hind hooves reach forward at a canter and gallop, and tips back as they push off. The bend
    // is shared by the two joints of the loins (0.6 and 0.4), and the root is put where the back's joint stays still
    const hf = reach > 0.01 ? (this.L[2].fz + this.L[3].fz) / (2 * reach) : 0, tuck = -(0.3 * Math.max(0, hf) - 0.08 * Math.max(0, -hf)) * run * move * up;
    const aL0 = -flex * 0.5 * up, aL = aL0 - tuck * 0.6, aB = -flex * 0.5 * up - tuck * 0.4, aC = flex * 0.4 * up, rt = rho + tuck;
    const ry = R.root[0] + (bob - lieY - 0.015 * move) * up - (1 - up) * 0.06 + rotY(rho, R.loin[0], R.loin[1]) + rotY(rho + aL0, R.back[0], R.back[1]) - rotY(rt, R.loin[0], R.loin[1]) - rotY(rt + aL, R.back[0], R.back[1]);
    const rz = R.root[1] + rotZ(rho, R.loin[0], R.loin[1]) + rotZ(rho + aL0, R.back[0], R.back[1]) - rotZ(rt, R.loin[0], R.loin[1]) - rotZ(rt + aL, R.back[0], R.back[1]);
    B.root.position.set(this.root0.x + sway + (s.side || 1) * 0.24 * smooth(0.3, 1, fall), ry, rz);      // (a horse on its side lies on the ground, not half in it: the game rolls it about its hooves' line)
    B.root.rotation.set(rt, 0, sway * -1.5); B.loin.rotation.set(aL, c.turn * 0.06, 0); B.back.rotation.set(aB, c.turn * 0.08, 0); B.chest.rotation.set(aC, c.turn * 0.1, 0);
    const breathe = 1 + (0.006 + 0.012 * this.go) * Math.sin(t * (1.6 + 5 * this.go)); B.back.scale.set(breathe, 1, 1); B.chest.scale.set(1 / breathe, 1, 1);
    // where the chest and hips now are (ignoring the small turn of the spine)
    let a = rho + tuck, py = ry, pz = rz; const hipA = a, hipY = py, hipZ = pz;
    py += rotY(a, R.loin[0], R.loin[1]); pz += rotZ(a, R.loin[0], R.loin[1]); a += aL; py += rotY(a, R.back[0], R.back[1]); pz += rotZ(a, R.back[0], R.back[1]); a += aB; py += rotY(a, R.chest[0], R.chest[1]); pz += rotZ(a, R.chest[0], R.chest[1]); a += aC; const chA = a, chY = py, chZ = pz;
    // ---- head and neck
    const g = gz, al = c.alert * (1 - c.graze), nodW = (1 - smooth(2.5, 4, v)) * move, nod = nodW * 0.07 * Math.sin(TAU * 2 * (ph - 0.02)) + run * 0.075 * Math.sin(TAU * (ph - 0.32)) * move;
    const chew = c.graze * 0.07 * Math.max(0, Math.sin(t * 6.1)) * (Math.sin(t * 0.7 + this.rnd) > -0.3 ? 1 : 0), stretch = run * 0.2 + smooth(2.5, 6, v) * 0.05;
    const ls = Math.sin(t * 0.37 + this.rnd) * 0.5 + Math.sin(t * 0.83) * 0.2, yaw = c.yaw + (1 - al) * (1 - move * 0.7) * (1 - c.graze) * ls * 0.5 + c.turn * 0.25, idle = (1 - move) * (1 - c.graze) * 0.03 * Math.sin(t * 0.6 + this.rnd);
    B.neck1.rotation.set((g * 1.15 - al * 0.13 + nod * 0.6 + stretch * 0.8 + idle) * up - rho * 0.5 + limp * 0.3, yaw * 0.3, 0); B.neck2.rotation.set((g * 0.5 - al * 0.07 + nod * 0.4 + stretch * 0.25) * up + limp * 0.15, yaw * 0.3, 0);
    B.neck3.rotation.set((g * 0.35 - al * 0.02 - stretch * 0.3) * up + limp * 0.1, yaw * 0.25, 0); B.head.rotation.set((-g * 1.45 + al * 0.1 - nod * 0.55 - stretch * 0.62 + chew * 0.3) * up - limp * 0.15 + (s.pitch || 0), yaw * 0.3, 0);
    B.jaw.rotation.set(chew * 1.2 + run * 0.03 * (0.5 + 0.5 * Math.sin(TAU * ph)), 0, 0);
    const fl = (o) => Math.pow(Math.max(0, Math.sin(t * 1.3 + o) * Math.sin(t * 3.1 + o * 2)), 6), pin = run * 0.5;
    B.earL.rotation.set(-0.25 * al + 0.45 * pin + 0.3 * fl(1), 0.4 * fl(1), -0.15 * al + 0.5 * fl(1) - pin * 0.2); B.earR.rotation.set(-0.25 * al + 0.45 * pin + 0.3 * fl(4), -0.4 * fl(4), 0.15 * al - 0.5 * fl(4) + pin * 0.2);
    // ---- the tail: hangs and now and then swishes; streams out behind at speed
    const sw = Math.pow(Math.max(0, Math.sin(t * 0.9 + this.rnd)), 8) * Math.sin(t * 7) * (1 - run), lift = smooth(3, 12, v), wv = (i) => 0.05 * lift * Math.sin(TAU * ph * (run > 0.5 ? 1 : 2) - i * 0.9);
    B.tail1.rotation.set((0.2 + 0.5 * lift + 0.1 * al) * up + wv(0), 0, sw * 0.25); B.tail2.rotation.set(0.28 * lift + wv(1), 0, sw * 0.35); B.tail3.rotation.set(0.24 * lift + wv(2), 0, sw * 0.4); B.tail4.rotation.set(0.2 * lift + wv(3), 0, sw * 0.3); B.tail5.rotation.set(0.16 * lift + wv(4), 0, sw * 0.2);
    // ---- the legs
    for (let i = 0; i < 4; i++) {
      const L = this.L[i], b = L.b, on = L.on, u = L.u, fz = L.fz;
      // the hoof: on the ground sweeping back, then rolled over its toe, lifted and carried forward
      let fy = 0, sw2 = 0, hb = 0, hw = 0; const bias = L.w === 'f' ? -0.07 - 0.03 * run : 0.07 + 0.1 * run;
      if (on) { hb = brk * Math.pow(smooth(0.6, 1, u), 1.4); hw = hb; }
      else { sw2 = Math.sin(PI * u); fy = liftH * Math.pow(sw2, 0.8) * (L.w === 'f' ? 1 : 0.8); hb = brk * (1 - smooth(0, 0.5, u)); }
      // (a hoof turning about its toe carries its joint up and forward)
      const st = on ? Math.sin(PI * u) : 0, tY = L.toe[0], tZ = L.toe[1], Hy = L.H0[0] + fy + tY - rotY(hb, tY, tZ), Hz = L.H0[1] + fz + bias * move + tZ - rotZ(hb, tY, tZ);
      L.hy = Hy; L.hz = Hz; { const off = Math.max(0, Hy - L.H0[0]); shadeSet(this.shade, i, L.x, Hz + 0.04, 0.2 + 0.6 * off, 0.22 + 0.6 * off, 0.92 * up * (1 - smooth(0, 0.2, off))); }
      // the pastern: sinks under the weight in the middle of the step, follows the heel up, folds back as the hoof is carried
      const om = on ? lerp(-sink * st * move, hb * 0.85, smooth(0.6, 1, u)) : lerp(hb * 0.85, L.can + 0.95 * sw2 * smooth(0, 0.3, move) * (0.6 + 0.4 * run), smooth(0, 0.18, sw2));
      if (!on) hw = om + 0.35 * sw2 + 0.15 * hb;
      const Fy = Hy - rotY(om, L.dFH[0], L.dFH[1]), Fz = Hz - rotZ(om, L.dFH[0], L.dFH[1]);
      let r;
      if (L.w === 'f') {
        const Cy = chY + rotY(chA, L.top[0] + L.piv[0], L.top[1] + L.piv[1]), Cz = chZ + rotZ(chA, L.top[0] + L.piv[0], L.top[1] + L.piv[1]), lean = Math.atan2(Fz - Cz, Cy - Fy), ths = clamp(-lean * 0.62, -0.1, 0.3) * move;
        const sy = L.piv[0] - rotY(ths, L.piv[0], L.piv[1]), sz = L.piv[1] - rotZ(ths, L.piv[0], L.piv[1]), Sy = chY + rotY(chA, L.top[0] + sy, L.top[1] + sz), Sz = chZ + rotZ(chA, L.top[0] + sy, L.top[1] + sz);
        let Py = Sy + rotY(chA + ths, L.dSP[0], L.dSP[1]), Pz = Sz + rotZ(chA + ths, L.dSP[0], L.dSP[1]); const phi = fold * Math.pow(sw2, 0.9) * (1 - 0.35 * u);
        const ey = L.dEK[0] + rotY(phi, L.dKF[0], L.dKF[1]), ez = L.dEK[1] + rotZ(phi, L.dKF[0], L.dKF[1]), le = Math.hypot(ey, ez);
        let dy = Fy - Py, dz = Fz - Pz, d = Math.hypot(dy, dz), gy = 0, gz2 = 0; const far = (L.lh + le) * 0.9995;
        if (d > far) { const e = Math.min(d - far, 0.085) / d; gy = dy * e; gz2 = dz * e; Py += gy; Pz += gz2; dy = Fy - Py; dz = Fz - Pz; d = Math.hypot(dy, dz); }      // (the blade slides on the ribs toward a hoof that is out of reach)
        b[0].position.set(L.p0.x, L.p0.y + sy + rotY(-chA, gy, gz2), L.p0.z + sz + rotZ(-chA, gy, gz2));
        const dm = clamp(d, Math.abs(L.lh - le) + 0.01, far); dy *= dm / d; dz *= dm / d; d = dm;
        const aa = (L.lh * L.lh - le * le + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L.lh * L.lh - aa * aa)), uy = dy / d, uz = dz / d, Ey = Py + uy * aa + L.side * (-uz) * hh * -1, Ez = Pz + uz * aa + L.side * uy * hh * -1;
        const Th = wrapA(ang(Ey - Py, Ez - Pz) - ang(L.dPE[0], L.dPE[1])), Tr = wrapA(ang(Py + dy - Ey, Pz + dz - Ez) - ang(ey, ez));
        r = [ths, Th - (chA + ths), Tr - Th, phi, om - (Tr + phi), hw - om]; L.can = Tr + phi;
      } else {
        const hy = hipY + rotY(hipA, L.top[0], L.top[1]), hz = hipZ + rotZ(hipA, L.top[0], L.top[1]), kap = clamp(-(Hz - hz - (L.H0[1] - (R.root[1] + L.top[1]))) * 0.62, -0.45, 0.5) + 0.55 * sw2 * smooth(0, 0.3, move) * (0.45 + 0.75 * run);
        const Ky = Fy - rotY(kap, L.dKF[0], L.dKF[1]), Kz = Fz - rotZ(kap, L.dKF[0], L.dKF[1]); let dy = Ky - hy, dz = Kz - hz, d = Math.hypot(dy, dz); const dm = clamp(d, Math.abs(L.lf - L.lt) + 0.01, (L.lf + L.lt) * 0.9995); dy *= dm / d; dz *= dm / d; d = dm;
        const aa = (L.lf * L.lf - L.lt * L.lt + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L.lf * L.lf - aa * aa)), uy = dy / d, uz = dz / d, Sy = hy + uy * aa + L.side * (-uz) * hh * -1, Sz = hz + uz * aa + L.side * uy * hh * -1;
        const Tf = wrapA(ang(Sy - hy, Sz - hz) - ang(L.dHS[0], L.dHS[1])), Tt = wrapA(ang(hy + dy - Sy, hz + dz - Sz) - ang(L.dSK[0], L.dSK[1]));
        r = [Tf - hipA, Tt - Tf, kap - Tt, om - kap, hw - om]; L.can = kap;
      }
      // lying down, and falling: the legs fold, then go slack
      if (c.lie > 0.01) { const f = c.lie, to = L.w === 'f' ? [0.1, -0.5, 0.25, 2.1, 0.3, 0.2] : [-0.7, 1.2, -1.5, 0.3, 0.2]; for (let j = 0; j < r.length; j++) r[j] = lerp(r[j], to[j], f); }
      if (fall > 0) { const f = smooth(0, 0.8, fall), q = Math.sin(i * 2.3 + this.rnd) * 0.22, to = L.w === 'f' ? [0.05, -0.25 + q, 0.3, 0.7 + q, 0.4, 0.3] : [0.35 + q, -0.3, 0.25 + q, 0.3, 0.2]; for (let j = 0; j < r.length; j++) r[j] = lerp(r[j], to[j], f); }
      for (let j = 0; j < b.length; j++) b[j].rotation.x = r[j];
      b[0].rotation.z = fall > 0 ? (L.sd * (s.side || 1) > 0 ? 0.05 : -0.18 * (s.side || 1)) * smooth(0.3, 1, fall) : 0;
    }
    shadeSet(this.shade, 4, 0, -0.22, 0.62, 1.35, 0.4 * up); this.shade.geometry.attributes.position.needsUpdate = true; this.shade.geometry.attributes.k.needsUpdate = true;
    // how much of it to draw, by how far the camera is
    if (gfx.cam && dt > 0) { const d2 = this.g.position.distanceToSquared(gfx.cam.position); this.lod(d2 < 16 * 16 ? 0 : d2 < 52 * 52 ? 1 : 2); }
    if (this.tackOn && this.tackOn.step) this.tackOn.step(this, dt);
  }
  dispose() { this.coatMat.dispose(); this.hairMat.dispose(); this.skel.dispose(); this.shade.geometry.dispose(); if (this.tackOn && this.tackOn.dispose) this.tackOn.dispose(this); }
}
horse.Rig = HorseRig;
// the height of the back's middle line at z, and how far out the barrel's side is there, from the file's measurements
function topAt(I, z) { const T2 = I.topline; for (let i = 1; i < T2.length; i++) if (z <= T2[i][0]) { const f = clamp((z - T2[i - 1][0]) / (T2[i][0] - T2[i - 1][0]), 0, 1); return lerp(T2[i - 1][1], T2[i][1], f); } return T2[T2.length - 1][1]; }
function girthHalf(I, z) { let best = null; for (const r of I.rings) if (!best || Math.abs(r.z - z) < Math.abs(best.z - z)) best = r; let w = 0; for (const p of best.pts) w = Math.max(w, p[0]); return w; }
horse.topAt = topAt; horse.girthHalf = girthHalf; horse.strideAt = strideAt;
})();
