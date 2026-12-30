/*
 * What people are made of close up (TW.Skin): skin that lets light in and has pores, eyes that are drawn, look about and blink,
 * woven wool, fleece, leather, hair and metal. The light on skin, the eye and the small repeating pictures of pores and threads are
 * the site's shared ones (../peoplekit/people.js, RealPeople.face); without that file people keep a plain version of each.
 *   S.measure(root)       once for each kind of person: where the eyes are and their colour, the colour of the skin
 *   S.dress(material, about, seed)     the material of one person; about = what measure() gave -> { tick(time) } for the eyes
 * A person is one mesh and one picture. What each part of it is made of is in the mesh (`_mat`): x skin, z eyeball, and y the gloss that
 * tools/people/dress.py gives each kind of piece, so here it says which piece it is: fleece .02, wool .05, hair .22, leather .3, metal .75.
 */
(function () {
  'use strict';
  var T = THREE, S = TW.Skin = {}, V3 = T.Vector3, face = window.RealPeople && RealPeople.face, v = new V3();
  var lin = function (c) { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };

  S.measure = function (root) {
    var o = { ball: new T.Vector4(.034, 1.77, .099, .018), iris: new V3(.10, .13, .15), tone: new V3(.5, .33, .25) }, me = null; root.traverse(function (m) { if (m.isSkinnedMesh && m.name === 'Body') me = m; }); if (!me) return o;
    var A = me.geometry.attributes, P = A.position, M = A._mat, U = A.uv, i, n = 0, lo = new V3(9, 9, 9), hi = new V3(-9, -9, -9), eye = [], skin = [], im = me.material.map && me.material.map.image; if (!M) return o;
    // the front of an eyeball is a cap: its middle and its size say where the whole ball is
    for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(me.bindMatrix); if (M.getZ(i) > .5) { if (v.x > 0) { lo.min(v); hi.max(v); eye.push([v.x, v.y, v.z, U.getX(i), U.getY(i)]); } } else if (M.getX(i) > .85) skin.push(i); }
    if (eye.length > 8) { var w = (hi.x - lo.x + hi.y - lo.y) / 4, d = hi.z - lo.z, r = (w * w + d * d) / (2 * d); o.ball.set((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, hi.z - r, r); }
    scalp(root, me, o.ball);
    try {
      var W = im.width, H = im.height, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), px; c.width = 256; c.height = Math.round(256 * H / W); x.drawImage(im, 0, 0, c.width, c.height); px = x.getImageData(0, 0, c.width, c.height).data; o.tone.set(0, 0, 0);
      skin.forEach(function (k) { if (P.getY(k) < o.ball.y - .1) return; var q = (Math.min(c.height - 1, U.getY(k) * c.height | 0) * 256 + Math.min(255, U.getX(k) * 256 | 0)) * 4; o.tone.x += lin(px[q]); o.tone.y += lin(px[q + 1]); o.tone.z += lin(px[q + 2]); n++; }); if (n) o.tone.multiplyScalar(1 / n); else o.tone.set(.5, .33, .25);
      // the colour of the iris: a ring round the pupil in their own picture. (The picture lies flat across the front of the eye, so two slopes find it.)
      var B = o.ball, near = eye.filter(function (e) { return Math.hypot(e[0] - B.x, e[1] - B.y) < B.w * .7; }), sx = 0, sy = 0, su = 0, sv = 0, xx = 0, yy = 0, u0 = 0, v0 = 0; near.forEach(function (e) { u0 += e[3] / near.length; v0 += e[4] / near.length; sx += (e[0] - B.x) / near.length; sy += (e[1] - B.y) / near.length; });
      near.forEach(function (e) { var a = e[0] - B.x - sx, b = e[1] - B.y - sy; xx += a * a; yy += b * b; su += a * (e[3] - u0); sv += b * (e[4] - v0); }); su /= xx; sv /= yy; u0 -= su * sx; v0 -= sv * sy;
      c.width = c.height = 1; var sum = [0, 0, 0], g = 0; for (i = 0; i < 24; i++) { var a = i / 24 * 6.283; if (Math.sin(a) > .5) continue; x.drawImage(im, Math.round((u0 + su * Math.cos(a) * B.w * .2) * W), Math.round((v0 + sv * Math.sin(a) * B.w * .2) * H), 1, 1, 0, 0, 1, 1); px = x.getImageData(0, 0, 1, 1).data; for (var j = 0; j < 3; j++) sum[j] += lin(px[j]); g++; }
      if (g) { var L = (sum[0] + sum[1] + sum[2]) / g / 3, k2 = Math.min(3, Math.max(.4, .075 / Math.max(.004, L))); o.iris.set(sum[0], sum[1], sum[2]).multiplyScalar(k2 / g); }
    } catch (e) { /* (the picture can't be read here: the usual colours do) */ }
    return o;
  };

  // Some people keep the hair of the head they came with, painted on the scalp. Its gloss is whatever that picture had, so it would pass for wool:
  // what hangs together with the skin of the face is found, and what isn't skin on it is marked as hair (brows and stubble as nothing special).
  function scalp(root, me, B) {
    var g = me.geometry, P = g.attributes.position, M = g.attributes._mat, ix = g.index, n = P.count, up = new Int32Array(n), at = {}, i, k, face = {}, done = []; if (!ix) return;
    var top = function (a) { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, join = function (a, b) { a = top(a); b = top(b); if (a !== b) up[a] = b; };
    for (i = 0; i < n; i++) up[i] = i; for (i = 0; i < n; i++) { k = Math.round(P.getX(i) * 5e3) + ',' + Math.round(P.getY(i) * 5e3) + ',' + Math.round(P.getZ(i) * 5e3); if (at[k] == null) at[k] = i; else if (M.getX(i) > .02 || M.getX(at[k]) > .02 || Math.abs(M.getY(i) - M.getY(at[k])) < .3) join(i, at[k]); }
    for (i = 0; i < ix.count; i += 3) { join(ix.getX(i), ix.getX(i + 1)); join(ix.getX(i), ix.getX(i + 2)); }
    for (i = 0; i < n; i++) if (M.getX(i) > .85 && P.getY(i) > B.y - .06 && P.getY(i) < B.y + .06) face[top(i)] = 1;
    var set = []; for (i = 0; i < n; i++) if (M.getX(i) < .5 && M.getZ(i) < .5 && P.getY(i) > B.y - .13 && Math.abs(P.getX(i)) < .13 && face[top(i)]) set.push(i, P.getY(i) > B.y + .045 || P.getZ(i) < B.z - .05 ? .22 : .16);
    var mark = g.userData.scalp = {}; for (i = 0; i < set.length; i += 2) mark[set[i]] = 1;
    root.traverse(function (m) { var A = m.isSkinnedMesh && m.geometry.attributes._mat; if (!A || A.count !== n || done.indexOf(A.data || A) >= 0) return; done.push(A.data || A); for (var j = 0; j < set.length; j += 2) A.setY(set[j], set[j + 1]); (A.data || A).needsUpdate = true; });
  }

  // ------------------------------------------------------------------ the shader
  var VERT = [ TW.Mouth.VERT,
    'attribute vec4 _mat; varying vec4 vMat; uniform vec4 uBall; uniform float uShut; varying vec3 vRest, vRn, vAx, vLook, vBall; varying float vLidOn;',
    ''].join('\n');
  var MOVE = [
    '#include <begin_vertex>',
    ' vMat = _mat; vRest = position; vRn = normal; vLidOn = 0.0; vMo = vec4(aMo2.z * 4.0, aMo2.w, aMo1.w, aMo2.y); transformed += twMouth();',
    ' { vec3 c = vec3(position.x > 0.0 ? uBall.x : -uBall.x, uBall.yz), d = position - c; vBall = d / uBall.w;',
    // a lid is skin that lies on the ball: to shut, what is above the gap turns down round it, most in the middle and less up the brow
    '  float near = (1.0 - smoothstep(1.35, 2.0, length(vBall))) * step(_mat.z, 0.5) * step(0.0, d.z);',
    '  if (near * uShut > 0.001) { float a = atan(d.y, d.z), w = near * step(0.0, a) * (1.0 - smoothstep(0.40, 0.95, a)) * sqrt(max(0.0, 1.0 - vBall.x * vBall.x * 0.95)) * uShut, b = a - 0.68 * w, r = max(length(d.yz), sqrt(max(0.0, 1.0 - vBall.x * vBall.x)) * uBall.w * 1.07); transformed.yz = c.yz + mix(vec2(length(d.yz)), vec2(r), min(1.0, w * 3.0)) * vec2(sin(b), cos(b)); vLidOn = w; }',
    ' }',
    '#ifdef USE_SKINNING',
    ' mat3 tk = mat3(modelViewMatrix) * mat3(skinMatrix); vAx = tk * vec3(1.0, 0.0, 0.0); vLook = tk * vec3(0.0, 0.0, 1.0);',
    '#else',
    ' vAx = mat3(modelViewMatrix) * vec3(1.0, 0.0, 0.0); vLook = mat3(modelViewMatrix) * vec3(0.0, 0.0, 1.0);',
    '#endif'].join('\n');
  var FRAG = [
    'uniform vec3 uRim; uniform vec4 uBall, uMouth; uniform vec3 uTone; varying vec4 vMat, vMo; varying vec3 vRest, vRn, vAx;',
    'float rpSkin = 0.0, rpHair = 0.0, rpEye = 0.0, rpCav = 0.0, twMetal = 0.0, twRough = 0.95, twWet = 1.0; vec3 twTilt = vec3(0.0);',
    // one of the small pictures laid on from three sides, by where the point is on the body at rest: the cloth, not the picture on it, sets how big a
    // thread is. Gives the tilt (in the body's own directions), adds how deep and how rough
    'vec3 twWrap(vec3 p, float what, float up, inout vec2 dr) { vec3 w = pow(abs(normalize(vRn)), vec3(TW_BLEND)); w /= w.x + w.y + w.z; vec3 t = vec3(0.0); vec4 q;',
    ' vec2 a = p.zy, b = p.xz, c = p.xy; if (up > 0.5) { a = a.yx; c = c.yx; }',
    ' vec2 ax = dFdx(a), ay = dFdy(a), bx = dFdx(b), by = dFdy(b), cx = dFdx(c), cy = dFdy(c);',
    ' if (w.x > TW_LEAST) { q = textureGrad(uPore, vec3(a, what), ax, ay) * 2.0 - 1.0; if (up > 0.5) q.xy = q.yx; t += w.x * vec3(0.0, q.y, q.x); dr += w.x * q.zw; }',
    ' if (w.y > TW_LEAST) { q = textureGrad(uPore, vec3(b, what), bx, by) * 2.0 - 1.0; t += w.y * vec3(q.x, 0.0, q.y); dr += w.y * q.zw; }',
    ' if (w.z > TW_LEAST) { q = textureGrad(uPore, vec3(c, what), cx, cy) * 2.0 - 1.0; if (up > 0.5) q.xy = q.yx; t += w.z * vec3(q.x, q.y, 0.0); dr += w.z * q.zw; }',
    ' return t; }', ''].join('\n');
  var MADE = [
    '#include <map_fragment>',
    '{ float g = vMat.y, bare = step(vMat.x, 0.35) * step(vMat.z, 0.5), wool = bare * (1.0 - smoothstep(0.11, 0.15, g)), fur = wool * (1.0 - smoothstep(0.03, 0.04, g)), hide = bare * smoothstep(0.245, 0.27, g) * (1.0 - smoothstep(0.4, 0.5, g));',
    '  twMetal = bare * smoothstep(0.55, 0.7, g); rpSkin = vMat.x * (1.0 - vMat.z); rpEye = step(0.5, vMat.z); rpCloth = wool; rpHair = bare * smoothstep(0.17, 0.2, g) * (1.0 - smoothstep(0.235, 0.26, g));',
    '  vec3 tone = diffuseColor.rgb / max(uTone, vec3(0.02)); float far = vViewPosition.z; vec2 dr = vec2(0.0);',
    '  if (rpEye > 0.5) { vec3 hue = uTone / max(dot(uTone, vec3(0.3333)), 0.01) / vec3(1.38, 0.92, 0.70); diffuseColor.rgb = rpEyeball() * mix(vec3(1.0), clamp(hue, 0.6, 1.25), 0.7); }      // (a dead man or a giant of ice has no pink in his eyes)',
    '  float k = 1.0 - smoothstep(4.0, 7.5, far), k2 = 1.0 - smoothstep(TW_FOLDS * 0.6, TW_FOLDS, far);      // (threads and pores are too small to see from further off; folds are not)',
    '  if (k2 > 0.0 && rpEye < 0.5) {',
    '   if (rpSkin > 0.3) { twTilt = twWrap(vRest * 36.0, 0.0, 0.0, dr) * 0.34 * k * rpSkin; dr *= k; rpCav = max(dr.x, 0.0) * rpSkin; diffuseColor.rgb *= 1.0 - 0.13 * dr.x; }',
    '   else if (rpHair > 0.5) { float back = smoothstep(uBall.y + 0.02, uBall.y + 0.06, vRest.y); twTilt = twWrap((vRest - vec3(0.0, uBall.y + 0.04, 0.0)) * mix(vec3(52.0, 4.5, 52.0), vec3(52.0, 52.0, 4.5), back), 0.0, 0.0, dr) * 0.8 * k; dr *= k; diffuseColor.rgb *= 1.0 - 0.45 * dr.x; }',
    '   else if (fur > 0.5) { twTilt = (twWrap(vRest * 7.0, 0.0, 0.0, dr) * 0.9 + twWrap(vRest * 21.0, 0.0, 0.0, dr) * 0.7) * k; dr *= k; diffuseColor.rgb *= 1.0 - 0.22 * dr.x; }',
    '   else if (wool > 0.5) { vec2 cr = vec2(0.0); twTilt = twWrap(vRest * 15.0, 2.0, 0.0, dr) * 0.75 * k + twWrap(vRest * 2.1, 4.0, 1.0, cr) * 0.95 * k2; dr *= k; diffuseColor.rgb *= 1.0 - 0.38 * dr.x - 0.16 * cr.x * k2; }',
    '   else if (hide > 0.5) { twTilt = twWrap(vRest * 15.0, 0.0, 0.0, dr) * 0.45 * k; dr *= k; diffuseColor.rgb *= 1.0 - 0.18 * dr.x; }',
    '  }',
    '  { float ld = smoothstep(0.15, 0.5, vLidOn) * step(0.3, rpSkin); diffuseColor.rgb = mix(diffuseColor.rgb, uTone * vec3(1.14, 1.14, 1.16), ld * 0.85); twTilt *= 1.0 - ld; }      // (a lid that is down shows skin that was folded away)',
    '  rpFine = dr.y; rpShift = rpHair > 0.5 ? rpStrands(diffuseColor.rgb) + dr.x * 0.2 : 0.0; rpGlint = clamp(rpGlint, 0.15, 1.1);',
    '  if (rpSkin > 0.3) rpFace(vec3(abs(vRest.x), vBall.yz * 0.02), tone, rpSkin);',
    '  twRough = mix(0.95, 0.35, g * bare); twRough = mix(twRough, 0.9, rpCloth) + 0.10 * rpFine; twRough = mix(twRough, 0.72, rpHair); twRough = mix(twRough, 0.36 + 0.2 * rpFine, twMetal);',
    '  twRough = mix(twRough, 0.62 - 0.17 * rpOily + 0.13 * rpFine, rpSkin); twRough = clamp(mix(twRough, 0.08, rpEye), 0.08, 1.0);',
    '  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.83, 0.81), rpSkin);',
    TW.Mouth.FRAG, ' }'].join('\n');
  var TILT = [
    'vec3 twX = normalize(vAx), twZ = normalize(vLook), twY = cross(twZ, twX); rpSoft = normal;',
    'if (rpEye < 0.5) {', '#include <normal_fragment_maps>', ' normal = normalize(mix(normal, rpSoft, 0.55 * rpCloth * (1.0 - step(vMat.y, 0.035)))); }',      // (the lumps painted on the wool made way for folds and threads)
    'if (dot(twTilt, twTilt) > 0.0) { vec3 t = twX * twTilt.x + twY * twTilt.y + twZ * twTilt.z; normal = normalize(normal + t - normal * dot(t, normal)); }',
    'if (vMo.x > 0.5) normal = normalize(mix(normal, normalize(vViewPosition) + twY * 0.35, 0.6));',      // (what light there is in a mouth comes in at the front)
    'if (rpEye > 0.5) normal = normalize(normal + (normal - twZ * dot(normal, twZ)) * rpCornea);',
    // hair is combed back over the head, and hangs in the beard
    'if (rpHair > 0.02) { vec3 s = mix(twY, normalize(twZ + twY * 0.25), smoothstep(uBall.y + 0.02, uBall.y + 0.06, vRest.y)); rpStrand = normalize(s - normal * dot(s, normal) + 0.001); }'].join('\n');
  var END = [
    '#include <lights_fragment_end>',
    '{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), cloth = (1.0 - vMat.x) * (1.0 - vMat.z);',
    '  reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.03, 0.98, 0.97), vMat.x);',
    '  float skyK = 0.45 + 0.55 * clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)) * 0.5 + 0.5, 0.0, 1.0);',
    // (it fades out again at the very edge: at full strength there it drew a one-pixel pale outline round an arm in front of the chest)
    '  reflectedLight.indirectSpecular += uRim * pow(1.0 - nv, 2.0) * smoothstep(0.0, 0.45, nv) * skyK * cloth * 0.55; }'].join('\n');

  S.dress = function (m, o, seed) {
    var low = !!(TW.R.q && TW.R.q.small), /* (a phone mostly lays each picture on from one side only) */ u = { uBall: { value: o.ball }, uTone: { value: o.tone }, uIris: { value: o.iris }, uShut: { value: 0 }, uFace: { value: new T.Vector4(.2, 0, 0, 0) }, uGaze: { value: new T.Vector4(0, 0, 0, 1) }, uGloss: { value: 1 } }, life = face ? face.life(u, seed) : null; Object.assign(u, TW.Mouth.uniforms());
    m.metalness = 0; m.roughness = 1; m.side = T.DoubleSide; if (face) u.uPore = { value: face.pores() };
    m.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, u); sh.uniforms.uRim = TW.R.rimU; TW.R.light(sh); if (!face) return;
      sh.vertexShader = VERT + sh.vertexShader.replace('#include <begin_vertex>', MOVE).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = twJawN(objectNormal);');
      sh.fragmentShader = (low ? '#define TW_BLEND 14.0\n#define TW_LEAST 0.12\n#define TW_FOLDS 9.0\n' : '#define TW_BLEND 5.0\n#define TW_LEAST 0.03\n#define TW_FOLDS 16.0\n') + face.fpars + FRAG + sh.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + face.direct)
        .replace('#include <map_fragment>', MADE)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = twRough;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = 0.9 * twMetal;')
        .replace('#include <normal_fragment_maps>', TILT)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= twWet; material.specularColorBlended *= twWet; material.specularF90 = twWet * mix(0.25, 1.0, max(max(vMat.x, vMat.z), vMat.y)); if (rpHair > 0.3) { material.specularColor *= 0.35; material.specularColorBlended *= 0.35; material.specularF90 = 0.12; }')
        .replace('#include <lights_fragment_end>', END + '\n' + face.wet);
    };
    m.customProgramCacheKey = function () { return 'tw-person' + (low ? '-low' : '') + (face ? '' : '-plain'); };
    return { u: u, tick: function (t) { if (!life) return; life.tick(t, 0); u.uShut.value = Math.max(0, (u.uFace.value.x - .2) / .8); } };
  };
})();
