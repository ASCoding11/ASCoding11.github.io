/*
 * People further off, until the People part has its own crowd (RP.Crowd; this file steps aside for it): every body the game has, one instanced
 * mesh each, moved by poses that were baked at the start from the very same actors that walk near you, so the change from one to the other
 * hardly shows. One draw call a body.
 *
 *   C.begin(); C.draw(look, fit, x, y, z, yaw, clip, phase, scale) for everybody, each frame; C.end()
 *   C.looks       how many bodies there are; C.body(look) its name for RP.Chars.spawn('guest', { body })
 *   C.stride(look, clip)   metres (or seconds, for those who stand) in one round of a clip. phase: 0 to 1
 *   C.outfit(look)         a new set of clothes, hair and skin for that body (fit); C.wear(actor, look, fit) puts it on a full actor
 *   C.CLIPS       walk run idle text talk listen phone cower
 */
(function () {
  'use strict';
  if (RP.Crowd) return;
  var T = THREE, C = RP.Crowd = { looks: 0, ready: false, own: true }, MAX = 48, KIND = [], G = null, ROW = {}, DYE, VDYE;
  C.CLIPS = ['walk', 'run', 'idle', 'text', 'talk', 'listen', 'phone', 'cower'];
  var FR = { walk: 16, run: 12, idle: 8, text: 8, talk: 14, listen: 8, phone: 10, cower: 6 }, rows = 0; C.CLIPS.forEach(function (k) { ROW[k] = rows; rows += FR[k]; });
  C.body = function (i) { return KIND[i].name; };
  C.fem = function (i) { return KIND[i].fem; };
  C.stride = function (i, clip) { return KIND[i].len[clip] || 1.4; };

  // ------------------------------------------------------------------ clothes
  // The six bodies wear one thing each. Their points say what is skin and what is cloth (`_mat`: skin, gloss, eye, cloth), so the cloth above
  // the waist, the cloth below it, the hair and the skin each get a colour of their own; folds and patterns stay, as light and dark of the new one.
  var TOPS = ['', '', '#e6e3db', '#cfd3d6', '#17181a', '#1b1c20', '#7d8086', '#4d5157', '#1f2c47', '#2a3a5c', '#4a6485', '#8fa9c2', '#9c2b2b', '#5b1f2b', '#2e4a38', '#5d5f3f', '#c2922f', '#b89b76', '#d39aa6', '#2f6f73', '#c4622d', '#8d80ab', '#d9ccb2', '#6b4a35'],
    BOTS = ['', '', '#17181b', '#1d1f23', '#2c2e33', '#222b3d', '#3a506e', '#4a6484', '#7d97b0', '#a08c66', '#6b6e73', '#4c4a38', '#3a2c25'], SKIN = [[1, 1, 1], [1, 1, 1], [0.86, 0.76, 0.68], [0.66, 0.51, 0.41], [0.42, 0.29, 0.22], [0.3, 0.2, 0.15]], HAIR = [1, 1, 0.6, 0.3, 0.18];
  function rgb(h) { if (!h) return [-1, -1, -1]; var c = new T.Color(h); return [c.r, c.g, c.b]; }
  C.outfit = function (look) { var k = KIND[look], pick = function (l) { return l[Math.floor(Math.random() * l.length)]; }, t = pick(TOPS), b = k && k.one ? t : pick(BOTS), s = Math.floor(Math.random() * SKIN.length), h = s > 3 ? 0.18 : pick(HAIR), a = rgb(k && k.lt < 0.012 ? '' : t), d = rgb(k && k.lb < 0.004 && b === '' ? '' : b), q = SKIN[s]; return { key: t + b, top: t, a: new Float32Array([a[0], a[1], a[2], h, d[0], d[1], d[2], q[0], q[1], q[2]]) }; };
  VDYE = ' vDye = vec3(smoothstep(0.90, 0.96, max(position.y, step(0.29, abs(position.x)))), smoothstep(1.50, 1.56, position.y), 0.0);';
  DYE = ['{ float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), clo = vMat.w * (1.0 - vMat.x);',
    '  float up = step(0.5, vDye.x); vec3 dye = mix(dB, dT.rgb, up); float ref = mix(uRef.y, uRef.x, up), on = step(0.0, dye.r);',
    '  vec3 dyed = dye * (0.22 + 0.78 * clamp(lum / max(ref, 0.004), 0.0, 1.9)); diffuseColor.rgb = mix(diffuseColor.rgb, dyed, clo * on * 0.94);',
    '  diffuseColor.rgb *= mix(vec3(1.0), dS, vMat.x * (1.0 - vMat.z)); diffuseColor.rgb *= mix(1.0, dT.a, vDye.y * (1.0 - vMat.x) * (1.0 - vMat.z) * (1.0 - vMat.w)); }'].join('\n');
  // on a full actor: its own copy of the body's material (one shader for all), then only numbers change
  // the same for anybody else (an officer): C.dress(actor, top, trousers), as '#rrggbb'
  var REF = {};
  C.dress = function (a, top, bot) { var me = null; a.root.traverse(function (o) { if (o.isSkinnedMesh && o.name === 'LOD2') me = o; }); if (!me || !me.geometry.attributes._mat) return; var id = me.geometry.uuid, r = REF[id]; if (!r) { var s = new Set(me.geometry.index.array); r = REF[id] = cloth(me, Array.from(s)); } var t = rgb(top), b = rgb(bot); wear(a, { lt: r[0], lb: r[1] }, [t[0], t[1], t[2], 1, b[0], b[1], b[2], 1, 1, 1]); };
  C.wear = function (a, look, fit) { if (KIND[look]) wear(a, KIND[look], fit.a); };
  function wear(a, k, f) {
    if (!a._dye) {
      var U = a._dye = { dT: { value: new T.Vector4() }, dB: { value: new T.Vector3() }, dS: { value: new T.Vector3() }, uRef: { value: new T.Vector2() } }, made = new Map(); a._hairs = [];
      a.root.traverse(function (o) {
        if (!o.isMesh || !o.material || Array.isArray(o.material)) return; var m = o.material, c = made.get(m); if (!c) { c = m.clone(); made.set(m, c); if (/^Hair/.test(o.name)) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = m.userData; a._hairs.push(c); }
          else { c.userData = m.userData; c.onBeforeCompile = function (sh) { m.onBeforeCompile.call(m, sh); for (var n in U) sh.uniforms[n] = U[n]; sh.vertexShader = 'varying vec3 vDye;\n' + sh.vertexShader.replace('vMat = _mat;', 'vMat = _mat;' + VDYE); sh.fragmentShader = 'varying vec3 vDye; uniform vec4 dT; uniform vec3 dB; uniform vec3 dS; uniform vec2 uRef;\n' + sh.fragmentShader.replace('(1.0 - 0.13 * vMat.x);', '(1.0 - 0.13 * vMat.x);\n' + DYE); }; c.customProgramCacheKey = function () { return m.customProgramCacheKey() + '-dyed'; }; } } o.material = c;
      });
    }
    var u = a._dye; u.dT.value.set(f[0], f[1], f[2], f[3]); u.dB.value.set(f[4], f[5], f[6]); u.dS.value.set(f[7], f[8], f[9]); u.uRef.value.set(k.lt, k.lb); for (var i = 0; i < a._hairs.length; i++) a._hairs[i].color.setScalar(f[3]);
  }
  // how light the cloth is above and below the waist, from the picture itself
  function cloth(me, src) {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(me.material.map.image, 0, 0, 256, 256); var d = x.getImageData(0, 0, 256, 256).data, g = me.geometry.attributes, t = [0, 0, 0, 0]; function fr(v) { return Math.min(255, Math.floor((v - Math.floor(v)) * 256)); } function li(v) { return Math.pow(v / 255, 2.2); }
    src.forEach(function (i) { var w = g._mat.getW(i) * (1 - g._mat.getX(i)); if (w < 0.5) return; var p = (fr(g.uv.getY(i)) * 256 + fr(g.uv.getX(i))) * 4, l = 0.2126 * li(d[p]) + 0.7152 * li(d[p + 1]) + 0.0722 * li(d[p + 2]), k = g.position.getY(i) > 0.93 || Math.abs(g.position.getX(i)) > 0.29 ? 0 : 2; t[k] += l; t[k + 1]++; }); return [t[0] / Math.max(1, t[1]), t[2] / Math.max(1, t[3])];
  }

  // one body: its lightest shape, and where each of its points is in every frame of every clip
  function bake(name) {
    var a = RP.Chars.spawn('guest', { body: name, tint: '#ffffff' }), me = null, i, f; a.root.traverse(function (o) { if (o.isSkinnedMesh && o.name === 'LOD2') me = o; }); if (!me) { a.dispose(); return null; }
    var ix = me.geometry.index.array, map = new Map(), src = [], tri = new Uint16Array(ix.length); for (i = 0; i < ix.length; i++) { var n = map.get(ix[i]); if (n == null) { map.set(ix[i], n = src.length); src.push(ix[i]); } tri[i] = n; }
    var nv = src.length, pos = new Uint16Array(nv * rows * 4), nor = new Uint8Array(nv * rows * 4), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), len = {}, bp = me.geometry.attributes.position, half = T.DataUtils.toHalfFloat, inv = new T.Matrix4(), v = new T.Vector3();
    // (points that lie together share their normal, or the seams of the picture would show)
    var weld = {}, w = new Uint16Array(nv); for (i = 0; i < nv; i++) { var k = Math.round(bp.getX(src[i]) * 2000) + '_' + Math.round(bp.getY(src[i]) * 2000) + '_' + Math.round(bp.getZ(src[i]) * 2000); if (weld[k] == null) weld[k] = i; w[i] = weld[k]; }
    function snap(row) {
      a.root.updateMatrixWorld(true); inv.copy(a.root.matrixWorld).invert(); N.fill(0); for (var i = 0; i < nv; i++) { me.getVertexPosition(src[i], v); v.applyMatrix4(me.matrixWorld).applyMatrix4(inv); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
      for (i = 0; i < tri.length; i += 3) { var A = tri[i] * 3, B = tri[i + 1] * 3, D = tri[i + 2] * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[D] - P[A], vy = P[D + 1] - P[A + 1], vz = P[D + 2] - P[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (var k = 0; k < 3; k++) { var j = w[tri[i + k]] * 3; N[j] += x; N[j + 1] += y; N[j + 2] += z; } }
      for (i = 0; i < nv; i++) { var o = (row * nv + i) * 4, q = w[i] * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; pos[o] = half(P[i * 3]); pos[o + 1] = half(P[i * 3 + 1]); pos[o + 2] = half(P[i * 3 + 2]); pos[o + 3] = 15360; nor[o] = (N[q] / l * 0.5 + 0.5) * 255; nor[o + 1] = (N[q + 1] / l * 0.5 + 0.5) * 255; nor[o + 2] = (N[q + 2] / l * 0.5 + 0.5) * 255; }
    }
    // walked and run along a line for a while, then a picture each time the step has gone a frame further
    function gait(clip, sp) {
      var n = FR[clip], got = 0, last = -1, dt = 1 / 60, z = 0, p0 = null, went = 0, t = 0; a.resetAnim(); function go() { z += sp * dt; a.root.position.set(0, 0, z); a.drive({ speed: sp, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: sp > 4 ? 1 : 0, turnRate: 0 }); a.update(dt); }
      for (f = 0; f < 90; f++) go(); var u0 = a.phase, un = 0, prev = a.phase; while (got < n && t++ < 900) { go(); var d = a.phase - prev; if (d < 0) d += 1; prev = a.phase; un += d; went += sp * dt; var fr = Math.floor(a.phase * n); if (fr !== last && !(p0 && p0[fr])) { p0 = p0 || {}; p0[fr] = 1; snap(ROW[clip] + fr); got++; } last = fr; } len[clip] = un > 0 ? went / un : 1.4;
    }
    function still(clip) {
      var c = RP.Anim.clips[clip === 'idle' ? a._idleN : a.sex === 'f' && RP.Anim.clips[clip + 'F'] ? clip + 'F' : clip] || RP.Anim.clips.idle, n = FR[clip], dur = Math.min(c.dur, 9), dt = dur / n; a.resetAnim(); a.root.position.set(0, 0, 0); a.drive({ speed: 0, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: 0, turnRate: 0 }); a._idleT = 0; a.setIdle(clip === 'idle' ? null : c === RP.Anim.clips[clip + 'F'] ? clip + 'F' : clip, 0); a._habitN = -99; for (f = 0; f < 20; f++) a.update(1 / 30);
      for (f = 0; f < n; f++) { for (var j = 0; j < 6; j++) a.update(dt / 6); snap(ROW[clip] + f); } len[clip] = dur;
    }
    var cam = RP.R.camera, cp = cam.position.clone(); cam.position.set(0, 1.5, 3); gait('walk', 1.36); gait('run', 4.4); ['idle', 'text', 'talk', 'listen', 'phone', 'cower'].forEach(still); cam.position.copy(cp);
    var g = new T.InstancedBufferGeometry(), uv = new Float32Array(nv * 2), U = me.geometry.attributes.uv, dum = new Float32Array(nv * 3), mat = new Float32Array(nv * 4), W = me.geometry.attributes._mat, ref = cloth(me, src); for (i = 0; i < nv; i++) { dum[i * 3] = bp.getX(src[i]); dum[i * 3 + 1] = bp.getY(src[i]); dum[i * 3 + 2] = bp.getZ(src[i]); mat[i * 4] = W.getX(src[i]); mat[i * 4 + 1] = W.getY(src[i]); mat[i * 4 + 2] = W.getZ(src[i]); mat[i * 4 + 3] = W.getW(src[i]); uv[i * 2] = U.getX(src[i]); uv[i * 2 + 1] = U.getY(src[i]); }
    g.setIndex(new T.BufferAttribute(tri, 1)); g.setAttribute('position', new T.BufferAttribute(dum, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('_mat', new T.BufferAttribute(mat, 4)); [['aT', 4], ['aB', 3], ['aS', 3]].forEach(function (q) { g.setAttribute(q[0], new T.InstancedBufferAttribute(new Float32Array(MAX * q[1]), q[1]).setUsage(T.DynamicDrawUsage)); }); g.setAttribute('aA', new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(T.DynamicDrawUsage)); g.instanceCount = Infinity; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    var tp = new T.DataTexture(pos, nv, rows, T.RGBAFormat, T.HalfFloatType), tn = new T.DataTexture(nor, nv, rows, T.RGBAFormat, T.UnsignedByteType); [tp, tn].forEach(function (t) { t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; });
    var map0 = me.material.map; a.dispose(); return { name: name, fem: !!a.def.fem, g: g, tp: tp, tn: tn, map: map0, lt: ref[0], lb: ref[1], one: name === 'partyf1', len: len, tris: tri.length / 3 };
  }
  var HEAD = 'attribute vec3 aA; attribute vec4 _mat; attribute vec4 aT; attribute vec3 aB; attribute vec3 aS; varying vec4 vMat; varying vec3 vDye; varying vec4 dT; varying vec3 dB; varying vec3 dS; uniform highp sampler2D uP; uniform highp sampler2D uN;\n', POS = 'vec3 transformed = mix(texelFetch(uP, ivec2(gl_VertexID, int(aA.x)), 0).xyz, texelFetch(uP, ivec2(gl_VertexID, int(aA.y)), 0).xyz, aA.z);', NOR = 'vec3 objectNormal = mix(texelFetch(uN, ivec2(gl_VertexID, int(aA.x)), 0).xyz, texelFetch(uN, ivec2(gl_VertexID, int(aA.y)), 0).xyz, aA.z) * 2.0 - 1.0;';
  function mesh(k) {
    function patch(sh) { sh.uniforms.uP = { value: k.tp }; sh.uniforms.uN = { value: k.tn }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', NOR).replace('#include <begin_vertex>', POS + '\n vMat = _mat; dT = aT; dB = aB; dS = aS;' + VDYE); }
    var m = new T.MeshStandardMaterial({ map: k.map, roughness: 0.86, metalness: 0 }); m.name = 'walkers'; m.onBeforeCompile = function (sh) { patch(sh); sh.uniforms.uRef = { value: new T.Vector2(k.lt, k.lb) }; sh.fragmentShader = 'varying vec4 vMat; varying vec3 vDye; varying vec4 dT; varying vec3 dB; varying vec3 dS; uniform vec2 uRef;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 1.0 - 0.13 * vMat.x;\n' + DYE); }; m.customProgramCacheKey = function () { return 'walkers1'; };
    var d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.onBeforeCompile = patch; d.customProgramCacheKey = function () { return 'walkersD1'; };
    var im = new T.InstancedMesh(k.g, m, MAX); im.name = 'walkers ' + k.name; im.count = 0; im.visible = false; im.frustumCulled = false; im.matrixAutoUpdate = false; im.castShadow = RP.R.q ? !!RP.R.q.shadow : true; im.receiveShadow = true; im.customDepthMaterial = d; im.instanceMatrix.setUsage(T.DynamicDrawUsage); G.add(im); return im;
  }
  C.begin = function () { for (var i = 0; i < KIND.length; i++) KIND[i].im.count = 0; };
  C.draw = function (look, fit, x, y, z, yaw, clip, phase, scale) {
    var k = KIND[look], im = k && k.im; if (!im || im.count >= MAX) return false; var i = im.count++, n = FR[clip], f = (phase - Math.floor(phase)) * n, a = Math.floor(f) % n, A = k.g.attributes.aA.array, M = im.instanceMatrix.array, o = i * 16, c = Math.cos(yaw) * scale, s = Math.sin(yaw) * scale, F = fit.a, B = k.g.attributes, t = B.aT.array, b = B.aB.array, S = B.aS.array;
    M[o] = c; M[o + 1] = 0; M[o + 2] = -s; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = scale; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = s; M[o + 9] = 0; M[o + 10] = c; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
    A[i * 3] = ROW[clip] + a; A[i * 3 + 1] = ROW[clip] + (a + 1) % n; A[i * 3 + 2] = f - Math.floor(f); t[i * 4] = F[0]; t[i * 4 + 1] = F[1]; t[i * 4 + 2] = F[2]; t[i * 4 + 3] = F[3]; b[i * 3] = F[4]; b[i * 3 + 1] = F[5]; b[i * 3 + 2] = F[6]; S[i * 3] = F[7]; S[i * 3 + 1] = F[8]; S[i * 3 + 2] = F[9]; return true;
  };
  C.end = function () { for (var i = 0; i < KIND.length; i++) { var k = KIND[i], im = k.im; im.visible = im.count > 0; if (!im.count) continue; im.instanceMatrix.needsUpdate = true; var B = k.g.attributes; B.aA.needsUpdate = B.aT.needsUpdate = B.aB.needsUpdate = B.aS.needsUpdate = true; } };
  // the first six before the start; the late ones (evening clothes) while a menu or a loading screen is up, never during play
  function next() { var B = RP.Chars.BODIES, done = KIND.map(function (k) { return k.name; }); for (var n in B) if (B[n].civ && n !== 'waiter' && done.indexOf(n) < 0 && (!B[n].late || window.__late)) { var t = performance.now(), k = bake(n); if (!k) return false; k.im = mesh(k); KIND.push(k); C.looks = KIND.length; C.took = performance.now() - t; return true; } return false; }
  RP.sys.add('walkers', { order: 42, init: function () { G = new T.Group(); G.name = 'walkers'; RP.R.scene.add(G); while (next()); C.ready = true; }, start: function () { while (next()); }, frame: function (dt, sdt, on) { if (on === false && C.looks < 10) next(); } });
})();
