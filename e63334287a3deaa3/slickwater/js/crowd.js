/*
 * The crowd (RP.Crowd): many people for little. Those near you are full actors (RP.Chars); everybody else is drawn together, in one
 * call and one more for their shadows: one big mesh with all the bodies in it (T.BatchedMesh), one stack of small pictures, and a
 * table of poses, baked here from the same motion library the actors use, that the graphics card reads. Going from one to the
 * other keeps the body, the clothes and the step, so you don't see it.
 *
 *   var h = RP.Crowd.add({ x, y, z, yaw, act: 'walk', speed: 1.3, kind: 'guest', body: 'nym02', tint })   somebody (all but x, z may be left out)
 *       body: left out, the one seen least near there. Move them yourself: h.pos (feet), h.yaw, h.speed (m/s), h.act:
 *       'walk' (stands still at speed 0; runs above 2.8), 'stand', 'chat', 'phone', 'text', 'cower', and any act of
 *                  js/motion.js: 'lean', 'leanText', 'sit', 'film', 'handsUp' (the others are only seen near you: far away they stand)
 *       h.pack     the colour of the backpack they wear, or null (add() decides, or takes o.pack)
 *       h.carry    what they carry (js/motion.js), null for nothing; left out of add(), some have a coffee or a bag
 *       h.brolly   has an umbrella, and puts it up when it rains (left out: six in ten)
 *       h.style    how they walk (actor.gait)
 *       h.actor    the full actor while they are near, else null. h.onNear(h, actor), h.onFar(h, actor): told when that changes
 *       h.own      set it while something else moves the actor (RP.AI.spawnCiv(spot, { actor: h.actor })): this file then leaves it
 *                  alone, and keeps it. Set it back to false, with h.pos and h.yaw right, to give it back
 *       h.far      set it, and they are never drawn in full
 *   RP.Crowd.remove(h), RP.Crowd.clear()
 *   RP.Crowd.update(dt)    once a frame, after you have moved them (the system 'crowdview' does it)
 *   RP.Crowd.MAX           how many there can be at most
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, C = RP.Crowd = { list: [], MAX: 300, near: 0, drawn: 0 }, W = 256, NB = 67;
  // (js/peds.js has actors of its own for those on their way: these are for the others, js/idlers.js)
  //        full actors at most, within so many metres; how far the finer of the two far shapes goes; how far anybody is drawn
  var Q = { low: [2, 11, 13, 90, 22, 38, 62], medium: [6, 17, 12, 150, 25, 42, 78], high: [10, 28, 42, 200, 75, 130, 170] };   // (near ones, how near; the finer far shape up to; seen up to; the simple shape from; the next, some 40 pixels tall, from; the simplest, some 20, from)
  var ACTS = { walk: 32, run: 24, stand: 40, chat: 48, phone: 40, text: 40, cower: 24, lean: 40, leanText: 40, sit: 40, film: 16, handsUp: 32 }, SEC = { stand: 8, chat: 7, phone: 8, text: 8, cower: 3, lean: 5, leanText: 5, sit: 5, film: 3, handsUp: 5 };
  var mesh = null, shade = null, bones = null, info = null, atlas = null, REF = {}, SHAPE = {}, ROW = {}, rows = 0, pool = {}, slots = [], count = {}, cv, cx, made = 0, packed = null, coming = {};

  // ------------------------------------------------------------------ poses: 67 bones by 3 numbers of 4 a row, one row a moment
  // (a step takes some hundred moments of an actor, 30 ms and more: so it goes a little a frame. Gives a function that does a bit more, `ms` at most, and says true when it is through)
  function record(sex, name, act, from) {
    var a = new RP.Chars.Actor(name, { body: name }), n = ACTS[act], gait = act === 'walk' || act === 'run', v = act === 'run' ? 4.6 : 1.35, D = bones.image.data, inv = new T.Matrix4(), m = new T.Matrix4(), i = 0, b, R = REF[sex];
    a.lodLevel = 2; a.root.position.set(0, 0, 0); a.noFootIK = true;
    var take = function (row, k) {      // k: how much of it (the end of a long clip runs over into its beginning)
      inv.copy(a.root.matrixWorld).invert();
      for (b = 0; b < NB; b++) { var bn = a.bones[R.names[b]]; m.multiplyMatrices(inv, bn.matrixWorld).multiply(R.inv[b]); var e = m.elements, o = (row * NB * 3 + b * 3) * 4; for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) D[o + r * 4 + c] = D[o + r * 4 + c] * (1 - k) + e[c * 4 + r] * k; }
    };
    var next = 0, laps = 0, steps = 0, at0 = null, t0 = 0, last = 0, dt = 1 / 240, h = gait ? 0 : SEC[act] / n;
    // one moment more; true at the end
    function one() {
      var k = i++ - 90; if (k < 0) { a.update(1 / 60); last = a.phase; return false; }      // (first into the pose)
      if (!gait) { if (k > n + 6) { D.copyWithin((from + n) * NB * 12, from * NB * 12, (from + 1) * NB * 12); return true; } take(from + (k <= n ? k : k - n), k <= n ? 1 : 1 - (k - n) / 7); a.update(h); return false; }      // (six moments past the end blend back into the start)
      if (k >= 1600 || next > n) { if (!R[act]) R[act] = act === 'run' ? 2.6 : 1.45; return true; }
      a.update(dt); steps++; var p = a.phase; if (p < last - 0.5) { laps++; if (at0 == null) { at0 = laps; t0 = steps; } } last = p;
      if (at0 != null) { var u = (laps - at0) + p; if (u * n >= next) { take(from + next, 1); next++; } if (u >= 1 && !R[act]) R[act] = v * (steps - t0) * dt / u; } return false;
    }
    var end = false, begun = false;
    return function (ms) {
      var was = RP.Faces, cam = RP.R.camera, t = performance.now(); RP.R.camera = null; RP.Faces = null;
      try {
        if (!begun) { begun = true; if (!gait) a.act(act, { fade: 0, start: 0 }); a.drive({ speed: gait ? v : 0, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: act === 'run' ? 1 : 0, turnRate: 0 }); }
        while (!(end = one()) && performance.now() - t < ms);
      } finally { RP.Faces = was; RP.R.camera = cam; }
      if (end) { a.root.removeFromParent(); if (a.dispose) a.dispose(); R.done[act] = true; bones.needsUpdate = true; } return end;
    };
  }
  function skeleton(tpl) {
    var s = null; tpl.traverse(function (o) { if (o.isSkinnedMesh && !s) s = o; }); tpl.updateMatrixWorld(true);
    return { names: s.skeleton.bones.map(function (b) { return b.name; }), inv: s.skeleton.boneInverses.map(function (m) { return m.clone().multiply(s.bindMatrix); }), h: tpl.userData.h };
  }

  // ------------------------------------------------------------------ shapes
  // A body's two far shapes, stood in the reference skeleton of its sex, so that all share one table of poses; and round the head,
  // where the hair is, a plain shell in the hair's colour, or a woman with an afro would lose it at 25 metres.
  // (this one and shell stop now and then, yield, so that take can go on with them in the next frame)
  function* shape(name, lod, tpl, R) {
    var src = null, hair = [], S = skeleton(tpl), fix = [], i, k, j; tpl.traverse(function (o) { if (o.name === 'LOD' + lod) src = o; if (/^HairT?$/.test(o.name)) hair.push(o); });      // (Hair: the fur; HairT: long hair, a tail or a bun, which are cards)
    for (i = 0; i < NB; i++) { j = S.names.indexOf(R.names[i]); fix[i] = R.inv[i].clone().invert().multiply(S.inv[j]); }
    var toR = S.names.map(function (n) { return R.names.indexOf(n); }), g = src.geometry, I = g.index, at = g.attributes, map = new Map(), out = { p: [], n: [], u: [], b: [], i: [] }, v = new T.Vector3(), n = new T.Vector3(), a = new T.Vector3(), q = new T.Vector3(), mats = at._mat;
    for (i = 0; i < I.count; i++) {
      if (!(i & 127)) yield 0; var x = I.getX(i), y = map.get(x);
      if (y == null) {
        y = map.size; map.set(x, y); v.fromBufferAttribute(at.position, x); n.fromBufferAttribute(at.normal, x);
        var w = [], tot = 0; for (k = 0; k < 4; k++) w.push([toR[at.skinIndex.getComponent(x, k)], at.skinWeight.getComponent(x, k)]); w.sort(function (c, d) { return d[1] - c[1]; }); tot = w[0][1] + w[1][1] || 1;
        q.set(0, 0, 0); a.set(0, 0, 0); for (k = 0; k < 2; k++) { var f = w[k][1] / tot; q.addScaledVector(v.clone().applyMatrix4(fix[w[k][0]]), f); a.addScaledVector(n.clone().transformDirection(fix[w[k][0]]), f); } a.normalize();
        out.p.push(q.x, q.y, q.z); out.n.push(a.x, a.y, a.z); out.u.push(at.uv.getX(x), at.uv.getY(x)); out.b.push(w[0][0], w[1][0], Math.round(w[0][1] / tot * 255), Math.round((mats ? mats.getW(x) : 0) * 100));
      }
      out.i.push(y);
    }
    var hat = RP.Chars.hatOf ? RP.Chars.hatOf(name) : null, hd = R.names.indexOf('Head'); if (hat) yield* shell(out, hat, fix[hd].clone().multiply(new T.Matrix4().makeTranslation(hat.at.x, hat.at.y, hat.at.z)), hd, lod);
    else if (hair.length) yield* shell(out, hair, fix[R.names.indexOf('Head')], R.names.indexOf('Head'), lod);
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(new Float32Array(out.p), 3)); o.setAttribute('normal', new T.BufferAttribute(new Float32Array(out.n), 3)); o.setAttribute('uv', new T.BufferAttribute(new Float32Array(out.u), 2));
    o.setAttribute('aB', new T.BufferAttribute(new Uint8Array(out.b), 4)); o.setIndex(new T.BufferAttribute(new Uint32Array(out.i), 1)); o.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.3); return o;
  }
  // The simplest shape, for people some forty pixels tall: the points of the one before it that share a cell of CELL metres become one. (Points far
  // apart in the picture stay apart, at the same place, so that no sleeve takes on the colour of the trousers.)
  var CELL = 0.085;
  function simple(g, size) {
    var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, B = g.attributes.aB, I = g.index, cells = {}, pts = {}, of = [], cell = [], out = { p: [], n: [], u: [], b: [], i: [] }, i, k, c, v, no = 0;
    for (i = 0; i < P.count; i++) { var fine = P.getY(i) > 1.4 ? 0.7 : 1, z = (size || CELL) * fine; k = Math.round(P.getX(i) / z) + ',' + Math.round(P.getY(i) / z) + ',' + Math.round(P.getZ(i) / z); c = cells[k] || (cells[k] = { p: [0, 0, 0], n: 0, id: k, b: B.getX(i) }); c.p[0] += P.getX(i); c.p[1] += P.getY(i); c.p[2] += P.getZ(i); c.n++; cell[i] = k; }
    for (i = 0; i < P.count; i++) { k = cell[i] + '/' + Math.round(U.getX(i) * 6) + ',' + (U.getX(i) > 1 ? 0 : Math.round(U.getY(i) * 6)); v = pts[k]; c = cells[cell[i]]; if (!v) { v = pts[k] = { i: no++, n: [0, 0, 0] }; v.at = v.i * 3; out.p.push(c.p[0] / c.n, c.p[1] / c.n, c.p[2] / c.n); out.u.push(U.getX(i), U.getY(i)); out.b.push(B.getX(i), B.getY(i), B.getZ(i), B.getW(i)); } v.n[0] += N.getX(i); v.n[1] += N.getY(i); v.n[2] += N.getZ(i); of[i] = v; }
    for (k in pts) { v = pts[k]; var l = Math.hypot(v.n[0], v.n[1], v.n[2]); if (!(l > 0.05)) { v.n = [out.p[v.at], 0.02, out.p[v.at + 2]]; l = Math.hypot(v.n[0], v.n[1], v.n[2]); } /* (points that face opposite ways cancel out, and light on no direction at all is not a number: the glow made a burning white ball of it) */ out.n[v.at] = v.n[0] / l; out.n[v.at + 1] = v.n[1] / l; out.n[v.at + 2] = v.n[2] / l; }
    var had = {}; for (i = 0; i < I.count; i += 3) { var a = I.getX(i), b = I.getX(i + 1), d = I.getX(i + 2); if (cell[a] === cell[b] || cell[b] === cell[d] || cell[a] === cell[d]) continue; k = [cell[a], cell[b], cell[d]].sort().join('|'); if (had[k]) continue; had[k] = 1; out.i.push(of[a].i, of[b].i, of[d].i); }
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(new Float32Array(out.p), 3)); o.setAttribute('normal', new T.BufferAttribute(new Float32Array(out.n), 3)); o.setAttribute('uv', new T.BufferAttribute(new Float32Array(out.u), 2)); o.setAttribute('aB', new T.BufferAttribute(new Uint8Array(out.b), 4)); o.setIndex(new T.BufferAttribute(new Uint32Array(out.i), 1)); o.boundingSphere = g.boundingSphere.clone(); return o;
  }
  // A dome over the crown, and below it rows going straight down for as long as there is hair; each corner as far out as most of the hair in that direction.
  // Where there is none the corner lies inside the head, so the edge closes against the skin and leaves the face free.
  function* shell(out, hair, fx, head, lod) {
    var P = null, L = [].concat(hair), nu = lod === 1 ? 18 : 12, nd = lod === 1 ? 5 : 3, step = lod === 1 ? 0.045 : 0.075, v = new T.Vector3(), c = new T.Vector3(), i, j, B = new T.Box3(), D = [], nv;
    L.forEach(function (o) { P = o.geometry.attributes.position; for (i = 0; i < P.count; i += 2) B.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(fx)); }); B.getCenter(c); c.y = Math.max(c.y, B.max.y - 0.13); yield 0; nv = nd + Math.max(1, Math.min(lod === 1 ? 7 : 4, Math.round((c.y - B.min.y) / step)));
    for (i = 0; i < nu * (nv + 1); i++) D.push([]);
    L.forEach(function (o) { P = o.geometry.attributes.position; for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(fx).sub(c); var r = v.y > 0 ? v.length() : Math.hypot(v.x, v.z), k = v.y > 0 ? Math.round(Math.acos(M.clamp(v.y / r, -1, 1)) / Math.PI * 2 * nd) : Math.min(nv, nd + Math.floor(-v.y / step + 0.3)); D[k * nu + (Math.round(Math.atan2(v.x, v.z) / 6.2832 * nu) + nu) % nu].push(r); } });
    // how far out the head itself comes in each of those directions: the hair stays outside it, or the painted scalp shows through in patches (white hair was the worst)
    var bone = D.map(function () { return 0; }), bin = function (v) { var r = v.y > 0 ? v.length() : Math.hypot(v.x, v.z), k = v.y > 0 ? Math.round(Math.acos(M.clamp(v.y / r, -1, 1)) / Math.PI * 2 * nd) : Math.min(nv, nd + Math.floor(-v.y / step + 0.3)); k = k * nu + (Math.round(Math.atan2(v.x, v.z) / 6.2832 * nu) + nu) % nu; if (r > bone[k]) bone[k] = r; };
    yield 0; for (i = 0; i < out.i.length; i += 3) { if (i % 60 === 0) yield 0; var t = [out.i[i], out.i[i + 1], out.i[i + 2]]; if (t.some(function (x) { return out.b[x * 4] !== head; })) continue; for (j = 0; j < 28; j++) { var e0 = (j % 7) / 6, e1 = (j / 7 | 0) / 3 * (1 - e0), e2 = 1 - e0 - e1; v.set(0, 0, 0); [e0, e1, e2].forEach(function (e, q) { v.x += out.p[t[q] * 3] * e; v.y += out.p[t[q] * 3 + 1] * e; v.z += out.p[t[q] * 3 + 2] * e; }); bin(v.sub(c)); } }
    yield 0; var base = out.p.length / 3, rad = D.map(function (L, k) { var row = Math.floor(k / nu), front = Math.cos(k % nu / nu * 6.2832); if (L.length < (row > nd ? 14 : 5) || row >= nd - (lod === 1 ? 1 : 0) && front > 0.6) return 0.04; L.sort(function (a, b) { return a - b; }); return Math.max(L[Math.floor(L.length * 0.72)], row <= nd + 1 ? Math.min(bone[k], 0.14) + (lod === 1 ? 0.006 : 0.009) : 0); }), m = 0;      // (never over the face: a lock on the forehead would become a lid over the eye)
    for (i = 0; i < nu; i++) m = Math.max(m, rad[i]); for (i = 0; i < nu; i++) rad[i] = m;
    for (j = 0; j <= nv; j++) for (i = 0; i < nu; i++) {
      var th = Math.min(j / nd, 1) * Math.PI / 2, ph = i / nu * 6.2832, q = rad[j * nu + i]; v.set(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
      out.p.push(c.x + v.x * q, c.y + v.y * q - Math.max(0, j - nd) * step, c.z + v.z * q); out.n.push(v.x, v.y, v.z); out.u.push(2, 0.7 * ((Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1) + 0.3 * ((Math.sin((i + 31 * j) * 78.233) * 9631.7 % 1 + 1) % 1)); out.b.push(head, head, 255, 0);      // (u of 2: the hair's own colour; v: how light this lock of it is)
    }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      var a = j * nu + i, b = j * nu + (i + 1) % nu, d = a + nu, e = b + nu, no = 0; [a, b, d, e].forEach(function (k) { if (rad[k] <= 0.05) no++; }); if (no > 2) continue;
      if (j) out.i.push(base + a, base + d, base + b); out.i.push(base + b, base + d, base + e);
    }
  }

  // ------------------------------------------------------------------ drawing them
  var PARS = ['attribute vec4 aB; uniform highp sampler2D uBones, uInfo; flat varying vec2 vWho; flat varying vec3 vHair, vDye; flat varying vec4 vCoat; varying vec4 vC;',
    'mat4 poseOf(float b, float f) { int x = int(b + 0.5) * 3, y = int(f); vec4 a = mix(texelFetch(uBones, ivec2(x, y), 0), texelFetch(uBones, ivec2(x, y + 1), 0), fract(f)), c = mix(texelFetch(uBones, ivec2(x + 1, y), 0), texelFetch(uBones, ivec2(x + 1, y + 1), 0), fract(f)), d = mix(texelFetch(uBones, ivec2(x + 2, y), 0), texelFetch(uBones, ivec2(x + 2, y + 1), 0), fract(f)); return transpose(mat4(a, c, d, vec4(0.0, 0.0, 0.0, 1.0))); }',
    'mat4 bodyPose(vec4 i) { float w = aB.z / 255.0; mat4 m = poseOf(aB.x, i.x) * w; if (w < 0.99) m += poseOf(aB.y, i.x) * (1.0 - w); if (i.w > 0.01) { mat4 o = poseOf(aB.x, i.y) * w; if (w < 0.99) o += poseOf(aB.y, i.y) * (1.0 - w); m = m * (1.0 - i.w) + o * i.w; } return m; }'].join('\n') + '\n';
  var AT = '#include <batching_vertex>\n int whoI = int(getIndirectIndex(gl_DrawID)); vec4 who = texelFetch(uInfo, ivec2(whoI, 0), 0); mat4 bodyM = bodyPose(who);';
  function patch(m, key, lit) {
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uBones = { value: bones }; sh.uniforms.uInfo = { value: info }; sh.uniforms.uAtlas = { value: atlas }; 
      sh.vertexShader = PARS + sh.vertexShader.replace('#include <batching_vertex>', AT).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = mat3(bodyM) * objectNormal; if (dot(objectNormal, objectNormal) < 1e-6) objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = (bodyM * vec4(position, 1.0)).xyz; { vec4 i1 = texelFetch(uInfo, ivec2(whoI, 1), 0); vWho = vec2(floor(who.z), i1.x); vHair = i1.yzw; vCoat = texelFetch(uInfo, ivec2(whoI, 2), 0); vDye = texelFetch(uInfo, ivec2(whoI, 3), 0).xyz; } vC = vec4(uv, aB.w / 100.0, position.y);');
      if (lit) sh.fragmentShader = 'uniform highp sampler2DArray uAtlas; flat varying vec2 vWho; flat varying vec3 vHair, vDye; flat varying vec4 vCoat; varying vec4 vC;\n' + RP.Chars.DYE + sh.fragmentShader
        .replace('#include <map_fragment>', 'diffuseColor.rgb *= vC.x > 1.0 ? vHair * (0.72 + 0.62 * vC.y) : dye(texture(uAtlas, vec3(vC.xy, vWho.x)).rgb, vDye, vCoat, vC.z, vC.w);')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if (!(dot(normal, normal) > 0.5)) normal = normalize(vViewPosition);');
    };
    m.customProgramCacheKey = function () { return key; }; if (lit) RP.Chars.lit(m, true); return m;
  }
  function build() {
    // Room for the bodies that come here (a phone fetches ten of the 44, by chance which), for the patrol and the doormen, and for six that missions may bring: room for all was 6 MB too much here, and again on the card
    var B = RP.Chars.BODIES, soon = RP.Chars.coming, kinds = Object.keys(B).filter(function (n) { return B[n].ny && (!B[n].late || !soon || soon.indexOf(n) >= 0) || /^(patrol|door)/.test(n); }), low = !RP.R.q.shadow, nb = Math.min(kinds.length + 6, 64), i;
    ['m', 'f'].forEach(function (s) { for (var a in ACTS) { ROW[s + a] = rows; rows += ACTS[a] + 1; } });
    bones = new T.DataTexture(new Float32Array(NB * 3 * rows * 4), NB * 3, rows, T.RGBAFormat, T.FloatType); bones.needsUpdate = true;
    info = new T.DataTexture(new Float32Array(C.MAX * 4 * 4), C.MAX, 4, T.RGBAFormat, T.FloatType); info.needsUpdate = true;
    C.layers = nb; packed = RP.Squeeze && RP.Squeeze.array(W, W, nb, 'c', { aniso: low ? 1 : 4 }); if (packed) atlas = packed.tex;   // (packed where the card can read it: squeeze.js)
    else { atlas = new T.DataArrayTexture(new Uint8Array(W * W * 4 * nb), W, W, nb); atlas.format = T.RGBAFormat; atlas.encoding = T.sRGBEncoding; atlas.minFilter = T.LinearMipmapLinearFilter; atlas.magFilter = T.LinearFilter; atlas.generateMipmaps = true; atlas.anisotropy = low ? 1 : 4; atlas.needsUpdate = true; }
    C.TINTS = [null].concat(RP.Chars.CLOTH || []);
    cv = document.createElement('canvas'); cv.width = cv.height = W; cx = cv.getContext('2d', { willReadFrequently: true });
    var mat = patch(new T.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }), 'gb-crowd', true); mesh = new T.BatchedMesh(C.MAX, nb * 4100, nb * 15500, mat); mesh.name = 'crowd'; mesh.sortObjects = false; mesh.frustumCulled = false; mesh.receiveShadow = true; RP.R.scene.add(mesh);
    brollies = new T.InstancedMesh(RP.Motion.farUmbrella(), RP.Chars.lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide }), false, true), C.MAX); brollies.setColorAt(0, new T.Color(1, 1, 1)); brollies.count = 0; brollies.visible = false; brollies.frustumCulled = false; brollies.castShadow = !low; RP.R.scene.add(brollies);
    var many = function (g, n, name) { var o = new T.InstancedMesh(g, RP.Chars.lit(new T.MeshStandardMaterial({ vertexColors: !!g.attributes.color, roughness: 0.75, side: name === 'prams' ? T.DoubleSide : T.FrontSide }), false, true), n); o.setColorAt(0, new T.Color(1, 1, 1)); o.count = 0; o.visible = false; o.frustumCulled = false; o.castShadow = !low; o.name = name; RP.R.scene.add(o); return o; }; sacks = many(sack(), C.MAX, 'sacks'); sacks.material.side = T.DoubleSide; things = many(RP.Motion.farThing(), C.MAX, 'things'); prams = many(RP.Motion.farStroller(), 24, 'prams');
    if (!low) { mesh.castShadow = true; mesh.customDepthMaterial = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), 'gb-crowd-shade', false);
      // (a shadow does not show how many corners a person has: for its picture everybody is one of the simple shapes)
      var was = [], draw = mesh.onBeforeShadow; mesh.onBeforeShadow = function () { was.length = 0; C.list.forEach(function (h) { var l = h.d < 12 ? 2 : h.d < 25 ? 3 : 4; if (h.seen && h.lod < l) { was.push(h); mesh.setGeometryIdAt(h.id, SHAPE[h.body].id[l]); } }); draw.apply(this, arguments); };
      mesh.onAfterShadow = function () { was.forEach(function (h) { mesh.setGeometryIdAt(h.id, SHAPE[h.body].id[h.lod]); }); was.length = 0; }; }
  }
  // one more body: its shapes, its small picture; the first of each sex also gives the poses. A list of what is to be done, one of them a frame (each a few milliseconds; one that isn't through says false)
  function take(name) {
    var tpl = RP.Chars.template(name), B = RP.Chars.BODIES[name], sex = B.fem ? 'f' : 'm', col = null; if (!tpl || made >= C.layers) return null;
    if (!REF[sex]) {
      REF[sex] = skeleton(tpl); REF[sex].todo = Object.keys(ACTS); REF[sex].body = name; REF[sex].done = {};
    }
    var R = REF[sex], ac = null; R.todo.some(function (t) { return t === 'walk' || t === 'run' || t === 'stand' || RP.Motion.has(sex, t) ? (ac = t) : false; }); if (ac) { R.todo.splice(R.todo.indexOf(ac), 1); return [record(sex, R.body, ac, ROW[sex + ac])]; }
    var gs = [], id = []; coming[name] = 1; return [
      slowly(shape(name, 1, tpl, R), gs, 0), slowly(shape(name, 2, tpl, R), gs, 1), function () { gs[2] = simple(gs[1]); }, function () { gs[3] = simple(gs[1], 0.135); }, function () { gs[4] = simple(gs[1], 0.2); },
      // (about 3500 points a body. Should the room ever run out it grows: a full buffer throws, and the whole crowd would be switched off)
      function () {
        var nv = 0, ni = 0; gs.forEach(function (g) { nv += g.attributes.position.count; ni += g.index.count; }); if (nv > mesh.unusedVertexCount || ni > mesh.unusedIndexCount) { var haveV = mesh.geometry.attributes.position ? mesh.geometry.attributes.position.count : 0, haveI = mesh.geometry.index ? mesh.geometry.index.count : 0; if (haveV) { console.warn('crowd: more room for bodies'); mesh.setGeometrySize(haveV + nv * 6, haveI + ni * 6); } }
        id = gs.map(function (g) { return mesh.addGeometry(g); });
      },
      function () {
        tpl.traverse(function (o) { if (o.name === 'LOD1') col = o.material.map; }); cx.clearRect(0, 0, W, W); if (col.userData.small) { cx.putImageData(new ImageData(new Uint8ClampedArray(col.userData.small.buffer), W, W), 0, 0); col.userData.small = null; } else if (col.isCompressedTexture) { console.warn('crowd: no small picture of ' + name + ' (chars.js, small)'); cx.fillStyle = '#777'; cx.fillRect(0, 0, W, W); } else cx.drawImage(col.image, 0, 0, W, W);
        var hx = null; tpl.traverse(function (o) { if (o.userData && typeof o.userData.hair === 'string') hx = o.userData.hair; }); var ht = RP.Chars.hatOf && RP.Chars.hatOf(name); if (ht) hx = ht.color; var coat = tpl.userData.coat || [0.5, 0.5, 0.5, 0];
        var px = cx.getImageData(0, 0, W, W).data, S = { id: id, tris: gs.map(function (g) { return g.index.count / 3; }), layer: made++, sex: sex, coat: coat, hair: RP.col(hx || '#241a14'), hat: !!ht, h: tpl.userData.h / R.h };
        if (packed) packed.lay(S.layer, { px: new Uint8Array(px.buffer), w: W, h: W }).then(function () { SHAPE[name] = S; }, function (e) { console.warn('crowd', e); });
        else { atlas.image.data.set(px, S.layer * W * W * 4); if (atlas.addLayerUpdate) atlas.addLayerUpdate(S.layer); atlas.needsUpdate = true; SHAPE[name] = S; }
      }];
  }
  function slowly(g, to, i) { return function (ms) { var t = performance.now(), r; do r = g.next(); while (!r.done && performance.now() - t < ms); if (!r.done) return false; to[i] = r.value; }; }
  var todo = null, asked = [];      // asked: bodies somebody wanted before they were drawn; those come first (a museum guard shouldn't wait behind forty passers-by)
  // the next bit of it; `all` (behind the title and the dark picture): one body from end to end
  function bit(all) {
    if (!todo) { if (wait > 0) return; wait = all ? 0.12 : 0.05; var L = RP.Chars.KINDS.guest.concat(['patrol1', 'patrol2', 'patrolf', 'door1', 'door2']), i; L = asked.filter(function (n) { return L.indexOf(n) >= 0; }).concat(L); for (i = 0; i < L.length && !todo; i++) if (!SHAPE[L[i]] && !coming[L[i]] && RP.Chars.template(L[i])) todo = take(L[i]); }
    while (todo) { var f = todo.shift(), l = todo; if (!l.length) todo = null; if (f(all ? 1e9 : 2) === false) { l.unshift(f); todo = l; } if (!all) return; }
  }

  // ------------------------------------------------------------------ people
  var APART = 17;      // nobody this near (m) has the same body, as long as there is another to be had
  function twin(n, x, z, d) { return C.list.some(function (h) { return h.body === n && Math.hypot(h.pos.x - x, h.pos.z - z) < d; }); }
  function pick(kind, x, z, like) {
    var L = (RP.Chars.KINDS[kind || 'guest'] || []).filter(function (n) { return SHAPE[n] && (!like || !RP.Chars.BODIES[n].fem === !RP.Chars.BODIES[like].fem && (!RP.Chars.BODIES[n].job)); }), best = null, b = 1e9, mix = RP.Peds && RP.Peds.mix, wear = RP.Peds && RP.Peds.WEAR; if (!L.length) return null;
    if (kind !== 'doorman' && mix && wear) { var fit = L.filter(function (n) { var w = mix[wear[n]]; return w == null || w > 0.25; }); if (fit.length > 5) L = fit; }   // (work clothes at the hours and in the places for them: js/peds.js, S)
    // the body used least, and least near here: nobody meets their own double
    L.forEach(function (n) { var s = Math.random() * 0.5 + (count[n] || 0) * (RP.Chars.BODIES[n].job ? 9 : 2) + (RP.Chars.BODIES[n].job && kind !== 'doorman' ? 1 : 0) - 3 * Math.log(C.fit(n, x, z));      // (one at work for four others)
      C.list.forEach(function (h) { if (h.body === n) { var d = Math.hypot(h.pos.x - x, h.pos.z - z); if (d < APART) s += 40 + 3 * (APART - d); if (d < 70) s += (70 - d) / 7; } }); if (s < b) { b = s; best = n; } }); return best;
  }
  // ---- who belongs where: the bodies by what they wear, the districts (RP.Gps.zone) by who is out there, and how many times likelier than elsewhere that makes them
  var WEARS = {}; [['smart', 'nyf02 nyf05 nyf07 nyf11 nym01 nym06 nym11'], ['young', 'nyf03 nyf04 nyf06 nyf08 nyf12 nym02 nym04 nym08 nym12 nym13'], ['home', 'nyf01 nyf09 nyf10 nym03 nym05 nym07 nym09 nym10 nym22 nym24'], ['suit', 'nyf13 nyf14 nyf15 nyf16 nym14 nym15 nym16 nym17 nym18 nym19'], ['vest', 'nym20 nym21 nyf17'], ['sport', 'nym25 nyf19']].forEach(function (g) { g[1].split(' ').forEach(function (n) { WEARS[n] = g[0]; }); });
  var AREA = {}; [['office', "Midtown|Midtown East|Midtown South|Murray Hill|Flatiron District|Hudson Yards|Financial District|Civic Center|Garment District"], ['sights', "Theater District|The Battery|Central Park|Seaport|Dumbo"], ['posh', "Upper East Side|Upper West Side|SoHo|Tribeca|West Village|Brooklyn Heights|Battery Park City|Nolita|Gramercy|Meatpacking District|Chelsea|Hudson Square"], ['young', "Greenwich Village|East Village|Alphabet City|Lower East Side|Union Square|Williamsburg"], ['home', "Chinatown|Little Italy|East Harlem|Two Bridges|Long Island City|Greenpoint|Vinegar Hill|Roosevelt Island|Downtown Brooklyn|Hell's Kitchen|Kips Bay|Navy Yard"]].forEach(function (g) { g[1].split('|').forEach(function (n) { AREA[n] = g[0]; }); });
  var FIT = {   // style: how those walk and stand who have no way of their own (js/motion.js); pack, bag: how many times as many
    any: { style: ['own', 'own', 'office', 'tourist', 'young', 'cool'], pack: 1, bag: 1 },
    office: { smart: 1.8, young: 0.6, home: 0.7, style: ['own', 'office', 'office', 'office', 'tourist', 'cool'], pack: 0.8, bag: 0.8 },
    sights: { smart: 0.7, young: 1.3, home: 1.3, suit: 0.5, style: ['tourist', 'tourist', 'tourist', 'own', 'young', 'tourist'], pack: 0.9, bag: 1.2 },
    posh: { smart: 2, young: 0.9, home: 0.5, vest: 0.6, style: ['own', 'office', 'cool', 'own', 'cool'], pack: 0.5, bag: 1.5 },
    young: { smart: 0.5, young: 2.4, home: 0.7, suit: 0.4, style: ['young', 'young', 'cool', 'own', 'young', 'cool'], pack: 1.8, bag: 0.7 },
    home: { smart: 0.6, young: 0.9, home: 2, suit: 0.6, style: ['own', 'own', 'own', 'young', 'cool'], pack: 0.7, bag: 1.8 }
  };
  function area(x, z) { return RP.Gps && RP.Gps.zone && AREA[RP.Gps.zone(x, z)] || 'any'; }
  // how well a body goes with a place and the hour: 1 as elsewhere. Vests go home when the work ends, whatever the place
  C.fit = function (n, x, z) { var w = WEARS[n], h = RP.Clock ? RP.Clock.h : 12, k = w && FIT[area(x, z)][w] || 1; if (w === 'vest') k *= h > 6 && h < 16.5 && !(RP.Traffic && RP.Traffic.rest && RP.Traffic.rest()) ? 0.4 : 0.06; if (w === 'smart' && (h > 21 || h < 5)) k *= 0.6; if (w === 'young' && (h > 20 || h < 4)) k *= 1.5; return k; };
  C.area = area;
  // who has what in their hands: a coffee, shopping, a case with a suit
  function shops(o) { return o.x > -60 && o.x < 640 && o.z > 3720 && o.z < 4560 || o.x > 380 && o.x < 640 && o.z > -900 && o.z < 200; }     // (SoHo and Fifth Avenue)
  function load(n, o) { var r = Math.random(), b = 0.12 + 0.18 * FIT[area(o.x, o.z)].bag; if (shops(o) && r > 0.35 && r < 0.6) return 'bag'; return r < 0.12 ? 'coffee' : r < b ? 'bag' : r < b + 0.05 ? (/suit|office/.test(RP.Motion.styleOf(n) || '') ? 'case' : 'duffel') : null; }
  // and a backpack on some: students and visitors most of all, nobody at work or in a suit
  var PACK = ['#23262c', '#2b3a55', '#5b2a2a', '#3f4a35', '#23262c', '#6a5a44', '#7a7f86'];
  function packs(n, h) { if (RP.Chars.BODIES[n].job || h.style === 'office' || h.style === 'old' || h.carry === 'duffel' || h.carry === 'case' || h.carry === 'stroller') return null; return Math.random() < (h.style === 'young' ? 0.42 : h.style === 'tourist' ? 0.36 : 0.14) * FIT[area(h.pos.x, h.pos.z)].pack ? PACK[Math.floor(Math.random() * PACK.length)] : null; }
  function worn(h) { return h.pack && h.act !== 'sit' && h.act !== 'lean' && h.act !== 'leanText' ? h.pack : null; }     // (not against a wall or the back of a bench)
  // the colours that fewest of the same body have near here
  // (two dyes that look alike count as the same clothes: the dark suits had five colours of which three were navy)
  var LIKE = {};
  function likes(n) {
    if (LIKE[n]) return LIKE[n]; var q = SHAPE[n].coat, f = function (v) { return Math.pow(Math.max(0, v), 1 / 2.2); }, L = C.TINTS.map(function (t, i) { if (!i) return [f(q[0]), f(q[1]), f(q[2])]; var c = RP.col(RP.Chars.dyeOf(n, t)); return [f(c.r), f(c.g), f(c.b)]; });
    return LIKE[n] = L.map(function (a) { return L.map(function (b) { return M.clamp(1.25 - Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.16, 0, 1); }); });
  }
  function wash(n, x, z) { var S = [], K = likes(n), i, b = 0; for (i = 0; i < C.TINTS.length; i++) S[i] = Math.random() * 0.2; C.list.forEach(function (h) { if (h.body === n) { var w = 40 / (8 + Math.hypot(h.pos.x - x, h.pos.z - z)), k = K[h.tint]; for (var j = 0; j < S.length; j++) S[j] += w * k[j]; } }); for (i = 1; i < S.length; i++) if (S[i] < S[b]) b = i; return b; }
  C.likes = likes;
  C.ask = function (n) { if (!SHAPE[n] && asked.indexOf(n) < 0) asked.push(n); };   // somebody who may soon need this body
  C.add = function (o) {
    if (!mesh || C.list.length >= C.MAX) return null; if (o.body) C.ask(o.body); var n = o.body && SHAPE[o.body] ? o.body : pick(o.kind, o.x, o.z); if (!n) return null;
    // (somebody asked for a kind of look that is already standing here: another one like it, but the one who was a passer-by a moment ago stays who they are)
    if (o.body && !C.again && o.tint == null && RP.Chars.BODIES[n].ny && !RP.Chars.BODIES[n].job && twin(n, o.x, o.z, APART)) n = pick('guest', o.x, o.z, n) || n; count[n] = (count[n] || 0) + 1;
    var h = { body: n, pos: new T.Vector3(o.x, o.y || 0, o.z), yaw: o.yaw || 0, speed: o.speed || 0, act: o.act || 'walk', tint: o.tint != null ? o.tint : count[n] > 1 ? wash(n, o.x, o.z) : 0, phase: Math.random(), carry: o.carry === undefined ? load(n, o) : o.carry, brolly: o.brolly == null ? Math.random() < 0.6 : o.brolly, style: o.style || RP.Motion.styleOf(n, FIT[area(o.x, o.z)].style), hue: Math.floor(Math.random() * 5), actor: null, own: false, f0: 0, f1: 0, w: 0, was: '', off: Math.random(), size: 0.97 + Math.random() * 0.06, d: 1e9 };
    h.pack = o.pack !== undefined ? o.pack : packs(n, h);
    h.id = mesh.addInstance(SHAPE[n].id[1]); h.lod = 1; mesh.setVisibleAt(h.id, false); h.seen = false; C.list.push(h);
    // somebody who sat here a moment ago (js/idlers.js): the same clothes, whatever anybody picks for them
    var g = C.again; if (g) { C.again = null; h.size = g.size; Object.defineProperty(h, 'tint', { get: function () { return g.tint; }, set: function () {} }); }
    return h;
  };
  C.remove = function (h) { var i = C.list.indexOf(h); if (i < 0) return; C.list.splice(i, 1); count[h.body]--; if (h.actor && !h.own) store(h); mesh.deleteInstance(h.id); };
  C.clear = function () { while (C.list.length) { C.list[0].own = false; C.remove(C.list[0]); } };
  function store(h) { var a = h.actor, k = h.body + '/' + h.tint; h.actor = null; a.root.visible = false; a.root.removeFromParent(); if (a.act) { a.act(null, { fade: 0 }); a.carry(null, null, true); a._speak = a._spW = 0; a._to = null; if (a.lookAt) a.lookAt(null); } if (h.onFar) h.onFar(h, a); (pool[k] = pool[k] || []).push(a); slots.push(k); while (slots.length > 12) { k = slots.shift(); a = pool[k].shift(); if (a && a.dispose) a.dispose(); } }
  function fetchActor(h) {
    var k = h.body + '/' + h.tint, a = pool[k] && pool[k].pop(); if (a) slots.splice(slots.indexOf(k), 1); else a = RP.Chars.spawn('guest', { body: h.body, tint: C.TINTS[h.tint] || 'none', plain: true });
    a.root.scale.setScalar(h.size); a.root.position.copy(h.pos); a.root.rotation.y = h.yaw; a.phase = h.phase; a._fresh = 3; if (a.resetAnim) a.resetAnim(); if (a.feel) a.feel(null); a.root.visible = true; RP.R.scene.add(a.root); h.actor = a; pose(h, 0); if (h.onNear) h.onNear(h, a);
  }
  // what they have in the hand: an umbrella when it rains, if they have one
  function wet(h) { return h.brolly && RP.Weather && RP.Weather.rain > 0.08 && h.act !== 'sit'; }
  // (js/peds.js has actors of its own for those near you: they get what they carry from here too. No coffee while on the phone or in fear)
  var BUSY = { text: 1, phone: 1, film: 1, cower: 1, run: 1 };
  function holds(h) { var w = h.carry === 'stroller' ? 'stroller' : wet(h) ? 'umbrella' : h.carry || null; return w === 'coffee' && (BUSY[h.act] || h.speed > 2.8) ? null : w; }
  function hue(h, w) { var L = w === 'umbrella' ? HUES : RP.Motion.HOLD[w].colors; return L[h.hue % L.length]; }
  // (what they are doing is asked of the body itself: for people js/peds.js moves, h.act stands still while they have one, and packs went through the backs of benches)
  function hold(h, a) { var w = a.rag || a.dead ? null : holds(h); if ((a._holds || null) !== w) a.carry(w, w ? hue(h, w) : null); if ((a._style || 'own') !== h.style) a.gait(h.style); if (a.backpack) a.backpack(a._act && /^(sit|lean$|leanText)/.test(a._act.name) ? null : worn(h)); }
  var HUES = ['#15171c', '#15171c', '#1c2740', '#5a1a20', '#20382c'], brollies = null, _c = new T.Color();
  function pose(h, dt) {
    var a = h.actor, go = h.act === 'walk' ? h.speed : 0; a.root.position.copy(h.pos); a.root.rotation.y = h.yaw;
    a.act(h.act === 'walk' || h.act === 'stand' ? null : h.act, { fade: dt ? 0.35 : 0 }); hold(h, a);
    a.drive({ speed: go, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: go > 4 ? 1 : 0, turnRate: 0 }); a.update(dt); h.phase = a.phase;
  }
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _t = new T.Vector3(), UP = new T.Vector3(0, 1, 0), wait = 0;
  // where a far person's hand is, in their own frame: from the same table of poses their shape is drawn with
  var things = null, prams = null, sacks = null, HB = {};
  // a backpack seen from some way off: rounded, a pocket below with a dark seam over it, two straps going over the shoulders. Its middle is the middle, the wearer looks along +z
  function sack() {
    var P = [], C2 = [], I = [], N = 12, R = [[-0.21, 0.09, 0.03, 0.7], [-0.2, 0.135, 0.07, 0.8], [-0.17, 0.148, 0.095, 0.95], [-0.04, 0.148, 0.1, 1], [-0.02, 0.147, 0.082, 0.45], [0, 0.146, 0.08, 1], [0.1, 0.14, 0.076, 1.04], [0.17, 0.12, 0.062, 1.1], [0.205, 0.075, 0.035, 1.15]], i, j;
    R.forEach(function (r) { for (j = 0; j < N; j++) { var a = j / N * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), e = 0.55; P.push(Math.sign(c) * Math.pow(Math.abs(c), e) * r[1], r[0], q > 0 ? 0.055 * Math.pow(q, 0.4) : -Math.pow(-q, e) * r[2]); C2.push(r[3], r[3], r[3]); } });
    for (i = 0; i < R.length - 1; i++) for (j = 0; j < N; j++) { var k = (j + 1) % N, a0 = i * N + j, b0 = i * N + k; I.push(a0, a0 + N, b0, b0, a0 + N, b0 + N); }
    for (j = 1; j < N - 1; j++) I.push((R.length - 1) * N, (R.length - 1) * N + j + 1, (R.length - 1) * N + j);
    [-1, 1].forEach(function (s) { var at = P.length / 3, S1 = [[0.14, 0.04], [0.22, 0.09], [0.235, 0.15], [0.19, 0.205], [0.04, 0.235]]; S1.forEach(function (q) { P.push(s * 0.078, q[0], q[1], s * 0.13, q[0], q[1]); C2.push(0.7, 0.7, 0.7, 0.7, 0.7, 0.7); }); for (i = 0; i < S1.length - 1; i++) { var o = at + i * 2; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C2, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function hand(sex, s, f, out) {
    var R = REF[sex], k = sex + s, i, e, D = bones.image.data, r = Math.floor(f), o; if (!HB[k]) { i = R.names.indexOf('middle_01_' + s); if (i < 0) return false; HB[k] = { i: i, p: new T.Vector3().setFromMatrixPosition(R.inv[i].clone().invert()) }; } e = HB[k]; o = (r * NB * 3 + e.i * 3) * 4;
    out.set(D[o] * e.p.x + D[o + 1] * e.p.y + D[o + 2] * e.p.z + D[o + 3], D[o + 4] * e.p.x + D[o + 5] * e.p.y + D[o + 6] * e.p.z + D[o + 7], D[o + 8] * e.p.x + D[o + 9] * e.p.y + D[o + 10] * e.p.z + D[o + 11]); return true;
  }
  var HAIRS = {}, DYES = {}, PLAIN = new T.Color(1, 1, 1);
  function dyes(h) { if (!h.tint) return PLAIN; var k = h.body + h.tint; return DYES[k] || (DYES[k] = RP.col(RP.Chars.dyeOf(h.body, C.TINTS[h.tint]))); }
  function hairs(h, S) { if (!h.tint || S.hat) return S.hair; var k = h.body + h.tint; if (HAIRS[k]) return HAIRS[k]; var x = RP.Chars.hairOf(h.body, C.TINTS[h.tint]); return (HAIRS[k] = x ? RP.col(x) : S.hair); }
  C.update = function (dt) {
    if (!mesh) return; var cam = RP.R.camera.position, q = Q[RP.R.qname] || Q.medium, D = info.image.data, i, h, n = 0, fresh = 0, drawn = 0, nb = 0, nt = 0, np = 0, ns = 0;
    wait -= dt; if (RP.G.loading || !RP.G.running) bit(true); else if (todo || wait <= 0) RP.sys.bit('people', bit);      // (one new body at a time, a little of it a frame)
    for (i = 0; i < C.list.length; i++) { h = C.list[i]; h.d = Math.hypot(h.pos.x - cam.x, h.pos.y + 1 - cam.y, h.pos.z - cam.z); }
    C.list.sort(function (a, b) { return a.d - b.d; });
    for (i = 0; i < C.list.length; i++) {
      h = C.list[i]; var S = SHAPE[h.body], full = h.own || !h.far && h.d < q[1] * (h.actor ? 1.15 : 1) && n < q[0] + (h.actor ? 2 : 0);
      if (full && !h.actor && fresh >= (h.d < 8 ? 3 : 1)) full = false; if (full) { n++; if (!h.actor) { fresh++; fetchActor(h); } } else if (h.actor) store(h);
      if (h.actor && !h.own) pose(h, dt); else if (h.actor && h.own && h.actor.root.visible) hold(h, h.actor);
      var see = !full && h.d < q[3]; if (see !== h.seen) { h.seen = see; mesh.setVisibleAt(h.id, see); } if (!see) continue; drawn++;
      // which rows of the table: where in the step, or in the long clip, they are; a change of what they do is blended over a third of a second
      var act = h.act === 'walk' ? h.speed > 2.8 ? 'run' : h.speed > 0.15 ? 'walk' : 'stand' : h.act, N = ACTS[act] || ACTS.stand, r = 0; if (!ACTS[act] || !REF[S.sex].done[act]) act = 'stand'; r = ROW[S.sex + act]; N = ACTS[act];
      if (act === 'walk' || act === 'run') h.phase = (h.phase + h.speed * dt / (REF[S.sex][act] * h.size * S.h)) % 1; else h.off = (h.off + dt / SEC[act]) % 1;
      var f = r + Math.min(0.9999, act === 'walk' || act === 'run' ? h.phase : h.off) * N; if (h.was !== act) { if (h.was) { h.f1 = h.f0; h.w = 1; } h.was = act; } h.f0 = f; if (h.w > 0) h.w = Math.max(0, h.w - dt / 0.33);
      var o = h.id * 4; D[o] = f; D[o + 1] = h.f1; D[o + 2] = S.layer; D[o + 3] = h.w; var t4 = C.MAX * 4 + o, hc = hairs(h, S); D[t4] = h.tint; D[t4 + 1] = hc.r; D[t4 + 2] = hc.g; D[t4 + 3] = hc.b; t4 += C.MAX * 4; D[t4] = S.coat[0]; D[t4 + 1] = S.coat[1]; D[t4 + 2] = S.coat[2]; D[t4 + 3] = S.coat[3] || 0; t4 += C.MAX * 4; hc = dyes(h); D[t4] = hc.r; D[t4 + 1] = hc.g; D[t4 + 2] = hc.b;
      var l = h.d < q[2] * (h.lod === 0 ? 1.1 : 1) ? 0 : h.d > q[6] * (h.lod === 4 ? 0.93 : 1) ? 4 : h.d > q[5] * (h.lod >= 3 ? 0.93 : 1) ? 3 : h.d > q[4] * (h.lod >= 2 ? 0.93 : 1) ? 2 : 1; if (l !== h.lod) { h.lod = l; mesh.setGeometryIdAt(h.id, S.id[l]); }
      _m.compose(h.pos, _q.setFromAxisAngle(UP, h.yaw), _s.setScalar(S.h * h.size)); mesh.setMatrixAt(h.id, _m);
      var w = h.d < 110 ? holds(h) : null, F = w && h.d < (w === 'coffee' ? 40 : 75) && RP.Motion.FAR[w];
      if (w === 'stroller' && np < 24) { _s.set(0, 0, 0.4 * S.h * h.size).applyQuaternion(_q).add(h.pos); _m.compose(_s, _q, _t.setScalar(S.h * h.size)); prams.setMatrixAt(np, _m); prams.setColorAt(np++, _c.copy(RP.col(hue(h, w)))); }
      else if (F && nt < C.MAX && hand(S.sex, w === 'coffee' ? 'r' : 'l', f, _s)) { if (w === 'coffee') _s.y += F[3]; _s.multiplyScalar(S.h * h.size).applyQuaternion(_q).add(h.pos); _m.compose(_s, _q, _t.set(F[0], F[1], F[2])); things.setMatrixAt(nt, _m); things.setColorAt(nt++, _c.copy(RP.col(hue(h, w)))); }
      if (h.d < 75 && ns < C.MAX && worn(h)) { _s.set(0, 1.255, -0.165).multiplyScalar(S.h * h.size).applyQuaternion(_q).add(h.pos); _m.compose(_s, _q, _t.setScalar(S.h * h.size)); sacks.setMatrixAt(ns, _m); sacks.setColorAt(ns++, _c.copy(RP.col(h.pack)).multiplyScalar(0.8)); }
      if (w === 'umbrella') { _s.set(0.17, 1.13, 0.2).applyQuaternion(_q).multiplyScalar(S.h * h.size).add(h.pos); _m.compose(_s, _q, _t.setScalar(1)); brollies.setMatrixAt(nb, _m); brollies.setColorAt(nb++, _c.copy(RP.col(HUES[h.hue]))); }
    }
    brollies.count = nb; brollies.visible = nb > 0; if (nb) { brollies.instanceMatrix.needsUpdate = true; brollies.instanceColor.needsUpdate = true; }
    things.count = nt; things.visible = nt > 0; prams.count = np; prams.visible = np > 0; sacks.count = ns; sacks.visible = ns > 0; [[things, nt], [prams, np], [sacks, ns]].forEach(function (p) { if (p[1]) p[0].instanceMatrix.needsUpdate = p[0].instanceColor.needsUpdate = true; });
    info.needsUpdate = true; C.near = n; C.drawn = drawn;
  };
  C.Q = Q; C.shapes = SHAPE;
  // how many bodies there are to choose from. (js/peds.js waits for six: the four that come before the title count as those)
  C.ready = function () { var n = mesh ? Object.keys(SHAPE).length : 0; return n >= 4 ? n + 2 : n; };
  RP.sys.add('crowdview', { order: 42, init: function () { build(); setTimeout(RP.Chars.readyLooks, 0); }, clear: C.clear, frame: function (dt, sdt) { C.update(sdt == null ? dt : sdt); } });
})();
