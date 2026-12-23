/*
 * People further off, until the People part has its own crowd (RP.Crowd; this file steps aside for it): every body the game has, one instanced
 * mesh each, moved by poses that were baked at the start from the very same actors that walk near you, so the change from one to the other
 * hardly shows. One draw call a body.
 *
 *   C.begin(); C.draw(look, tint, x, y, z, yaw, clip, phase, scale) for everybody, each frame; C.end()
 *   C.looks       how many bodies there are; C.body(look) its name for RP.Chars.spawn('guest', { body })
 *   C.stride(look, clip)   metres (or seconds, for those who stand) in one round of a clip. phase: 0 to 1
 *   C.CLIPS       walk run idle text talk listen phone cower
 */
(function () {
  'use strict';
  if (RP.Crowd) return;
  var T = THREE, C = RP.Crowd = { looks: 0, ready: false, own: true }, MAX = 40, KIND = [], G = null, ROW = {}, _m, _q, _e, _v, _s, _c;
  C.CLIPS = ['walk', 'run', 'idle', 'text', 'talk', 'listen', 'phone', 'cower'];
  var FR = { walk: 16, run: 12, idle: 8, text: 8, talk: 14, listen: 8, phone: 10, cower: 6 }, rows = 0; C.CLIPS.forEach(function (k) { ROW[k] = rows; rows += FR[k]; });
  C.body = function (i) { return KIND[i].name; };
  C.fem = function (i) { return KIND[i].fem; };
  C.stride = function (i, clip) { return KIND[i].len[clip] || 1.4; };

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
    var g = new T.InstancedBufferGeometry(), uv = new Float32Array(nv * 2), U = me.geometry.attributes.uv, dum = new Float32Array(nv * 3); for (i = 0; i < nv; i++) { uv[i * 2] = U.getX(src[i]); uv[i * 2 + 1] = U.getY(src[i]); }
    g.setIndex(new T.BufferAttribute(tri, 1)); g.setAttribute('position', new T.BufferAttribute(dum, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('aA', new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(T.DynamicDrawUsage)); g.instanceCount = Infinity; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    var tp = new T.DataTexture(pos, nv, rows, T.RGBAFormat, T.HalfFloatType), tn = new T.DataTexture(nor, nv, rows, T.RGBAFormat, T.UnsignedByteType); [tp, tn].forEach(function (t) { t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; });
    var map0 = me.material.map; a.dispose(); return { name: name, fem: !!a.def.fem, g: g, tp: tp, tn: tn, map: map0, len: len, tris: tri.length / 3 };
  }
  var HEAD = 'attribute vec3 aA; uniform highp sampler2D uP; uniform highp sampler2D uN;\n', POS = 'vec3 transformed = mix(texelFetch(uP, ivec2(gl_VertexID, int(aA.x)), 0).xyz, texelFetch(uP, ivec2(gl_VertexID, int(aA.y)), 0).xyz, aA.z);', NOR = 'vec3 objectNormal = mix(texelFetch(uN, ivec2(gl_VertexID, int(aA.x)), 0).xyz, texelFetch(uN, ivec2(gl_VertexID, int(aA.y)), 0).xyz, aA.z) * 2.0 - 1.0;';
  function mesh(k) {
    function patch(sh) { sh.uniforms.uP = { value: k.tp }; sh.uniforms.uN = { value: k.tn }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', NOR).replace('#include <begin_vertex>', POS); }
    var m = new T.MeshStandardMaterial({ map: k.map, roughness: 0.86, metalness: 0 }); m.name = 'walkers'; m.onBeforeCompile = patch; m.customProgramCacheKey = function () { return 'walkers1'; };
    var d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.onBeforeCompile = patch; d.customProgramCacheKey = function () { return 'walkersD1'; };
    var im = new T.InstancedMesh(k.g, m, MAX); im.name = 'walkers ' + k.name; im.count = 0; im.visible = false; im.frustumCulled = false; im.matrixAutoUpdate = false; im.castShadow = RP.R.q ? !!RP.R.q.shadow : true; im.receiveShadow = true; im.customDepthMaterial = d; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(T.DynamicDrawUsage); G.add(im); return im;
  }
  C.begin = function () { for (var i = 0; i < KIND.length; i++) KIND[i].im.count = 0; };
  C.draw = function (look, tint, x, y, z, yaw, clip, phase, scale) {
    var k = KIND[look], im = k && k.im; if (!im || im.count >= MAX) return false; var i = im.count++, n = FR[clip], f = (phase - Math.floor(phase)) * n, a = Math.floor(f) % n, A = k.g.attributes.aA.array, M = im.instanceMatrix.array, o = i * 16, c = Math.cos(yaw) * scale, s = Math.sin(yaw) * scale, l = im.instanceColor.array;
    M[o] = c; M[o + 1] = 0; M[o + 2] = -s; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = scale; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = s; M[o + 9] = 0; M[o + 10] = c; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
    A[i * 3] = ROW[clip] + a; A[i * 3 + 1] = ROW[clip] + (a + 1) % n; A[i * 3 + 2] = f - Math.floor(f); l[i * 3] = tint.r; l[i * 3 + 1] = tint.g; l[i * 3 + 2] = tint.b; return true;
  };
  C.end = function () { for (var i = 0; i < KIND.length; i++) { var k = KIND[i], im = k.im; im.visible = im.count > 0; if (!im.count) continue; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; k.g.attributes.aA.needsUpdate = true; } };
  // (a body or two at a time while the game loads its late ones; the first six before the start)
  C.more = function () { var B = RP.Chars.BODIES, done = KIND.map(function (k) { return k.name; }); for (var n in B) if (B[n].civ && n !== 'waiter' && done.indexOf(n) < 0 && RP.Chars.has(n)) { var k = bake(n); if (!k) return false; k.im = mesh(k); KIND.push(k); C.looks = KIND.length; return true; } return false; };
  RP.sys.add('walkers', { order: 42, init: function () {
    G = new T.Group(); G.name = 'walkers'; RP.R.scene.add(G); RP.Chars.has = RP.Chars.has || function (n) { try { return !RP.Chars.BODIES[n].late || !!window.__late; } catch (e) { return false; } }; while (C.more()) if (window.__late) break; C.ready = true;
  } });
})();
