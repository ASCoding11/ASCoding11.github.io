/*
 * What people wear (actor.wear):
 *
 *   actor.wear({ outfit: 'guard', mask: 'ski', hat: null, glasses: null })     only what you name changes; null takes it off
 *     outfit    Mara and Jonah: 'own', 'suit', 'guard' (the Bastion's), 'works' (hi-vis). Its file is fetched the first time, and the
 *               clothes change when it is here: wear() gives back a Promise. RP.Chars.fetchOutfit(who, outfit) fetches it early
 *     mask      'ski' (a balaclava: only the eyes show), 'scarf' (over nose and mouth). It is the person's own face mesh a few
 *               millimetres out, so it fits everybody and moves when they talk
 *     hat       'beanie', 'cap', 'patrol' (City Patrol's cap), 'door' (a doorman's), 'hard' (a builder's), 'bike' (a cyclist's helmet)
 *     glasses   'clear' or 'dark'
 *     color     '#hex' of the mask and the beanie or cap (dark grey if left out)
 *   actor.worn  what they have on now
 *   actor.backpack('#hex')     a backpack, both straps over the shoulders (null: none). Made to measure for each body, the straps bend with the shirt under them
 */
(function () {
  'use strict';
  var T = THREE, C = RP.Chars, AP = C.Actor.prototype, FIT = {}, MASKS = {}, HAIRS = {}, GEO = {}, HATM = {}, frame = null, glass = null;

  // measured once for each body, in its rest pose, from the middle of the head bone: the eyes, the top of the skull, how wide it is
  function fit(name) {
    if (FIT[name]) return FIT[name]; var tpl = C.template(name), face = null, hb = null, u = tpl.userData; tpl.updateMatrixWorld(true);
    tpl.traverse(function (o) { if (o.name === 'Face') face = o; if (o.name === 'Head') hb = o; });
    var at = hb.getWorldPosition(new T.Vector3()), e = u.eyes, P = face.geometry.attributes.position, v = new T.Vector3(), f = { at: at, e: e, top: 0, w: 0, back: 0, front: 0, q: hb.getWorldQuaternion(new T.Quaternion()).invert() }, line = e[1] + 0.045;
    for (var i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(face.bindMatrix).sub(at); f.top = Math.max(f.top, v.y); if (Math.abs(v.y - line) < 0.012) { f.w = Math.max(f.w, Math.abs(v.x)); f.back = Math.min(f.back, v.z); f.front = Math.max(f.front, v.z); } }
    f.line = line; return (FIT[name] = f);
  }

  // ------------------------------------------------------------------ masks: the same mesh, pushed out, cut by where it is in the rest pose
  var CUT = {   // p: metres from the head bone; kept where the test is true
    ski: 'vP.y > uE.y - 0.128 - 0.25 * clamp(0.02 - vP.z, 0.0, 0.06) && !(vP.z > uE.z - 0.035 && length(vec2(max(abs(vP.x) - uE.x, 0.0) / 0.026, (vP.y - uE.y - 0.002) / 0.0185)) < 1.0)',
    scarf: 'vP.y > uE.y - 0.135 - 0.5 * clamp(0.02 - vP.z, 0.0, 0.06) && vP.y < uE.y - 0.022 + 0.010 * smoothstep(0.03, 0.0, abs(vP.x)) - 0.25 * clamp(uE.z - 0.03 - vP.z, 0.0, 0.12)'
  };
  function maskMat(kind, hex, name) {
    var k = kind + hex + name; if (MASKS[k]) return MASKS[k]; var f = fit(name), m = new T.MeshStandardMaterial({ color: RP.col(hex), roughness: 0.96, metalness: 0, side: T.DoubleSide });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uAt = { value: f.at }; sh.uniforms.uE = { value: new T.Vector3(Math.abs(f.e[0]), f.e[1], f.e[2]) };
      sh.vertexShader = 'attribute vec4 _mat; uniform vec3 uAt; varying vec3 vP; varying float vEye;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position - uAt; vEye = _mat.z; transformed += objectNormal * 0.0058;');
      sh.fragmentShader = 'uniform vec3 uE; varying vec3 vP; varying float vEye;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'if (vEye > 0.6 || !(' + CUT[kind] + ')) discard; { float a = atan(vP.x, vP.z) * 90.0, kn = sin(a * 3.0) * 0.5 + 0.5, far = clamp(1.0 - fwidth(a * 3.0) * 0.4, 0.0, 1.0); diffuseColor.rgb *= mix(0.86, 0.62 + 0.48 * kn, far) * (0.94 + 0.06 * sin(vP.y * 2400.0) * far); }');   // (a rib knit)
    };
    m.customProgramCacheKey = function () { return 'gb-mask-' + kind; }; RP.Through.on(m); return (MASKS[k] = m);
  }
  function mask(a, kind, hex) {
    var mat = maskMat(kind, hex, a.body), out = [];
    a.model.traverse(function (o) {
      if (!o.isSkinnedMesh || !/^(Face|LOD\d)$/.test(o.name)) return; var m = new T.SkinnedMesh(o.geometry, mat); m.bind(o.skeleton, o.bindMatrix); m.name = 'Mask'; m.frustumCulled = o.frustumCulled; m.boundingSphere = o.boundingSphere;
      if (o.morphTargetInfluences) { m.morphTargetInfluences = o.morphTargetInfluences; m.morphTargetDictionary = null; } m.receiveShadow = true; m.userData.lods = o.userData.lods.slice(); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); out.push([o.parent, m]);
    });
    return out.map(function (x) { x[0].add(x[1]); return x[1]; });
  }

  // ------------------------------------------------------------------ hats, made to measure
  function hatGeo(name, kind) {
    var k = name + kind; if (GEO[k]) return GEO[k]; var f = fit(name), w = f.w + 0.006, l = (f.front - f.back) / 2 + 0.007, cz = (f.front + f.back) / 2, h = f.top - f.line + 0.012, list = [], g, p, i, x, y, z;
    if (kind === 'patrol' || kind === 'door') {
      // a band, a wide flat top that rises to the front, and a short stiff visor
      g = new T.CylinderGeometry(1.0, 1.0, 1, 28, 1, true); g.scale(w + 0.003, 0.036, l + 0.003); g.translate(0, f.line + 0.012, cz); list.push(paint(g, kind === 'door' ? 5 : 0.5));
      var P = [[1.0, 0.030], [1.30, 0.062], [1.34, 0.070], [1.22, 0.086], [0.6, 0.094], [0.001, 0.095]].map(function (q) { return new T.Vector2(q[0], q[1]); }); g = new T.LatheGeometry(P, 28); g.scale(w + 0.003, 1, l + 0.003); p = g.attributes.position;
      for (i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.max(0, p.getZ(i)) * 0.17 * Math.min(1, (p.getY(i) - 0.03) / 0.03)); g.computeVertexNormals(); g.translate(0, f.line, cz); list.push(paint(g, 1));
      g = new T.SphereGeometry(0.014, 12, 8); g.scale(1, 1.25, 0.35); g.translate(0, f.line + 0.058, cz + (l + 0.003) * 1.2); list.push(paint(g, 5));
    } else if (kind === 'hard') {   // a hard hat: a dome that stands off the head, a brim all round and longer in front
      g = new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2); p = g.attributes.position; for (i = 0; i < p.count; i++) { x = p.getX(i); y = p.getY(i); z = p.getZ(i); p.setXYZ(i, x * (w + 0.016), Math.pow(y, 0.9) * (h + 0.018), z * (l + 0.018)); } g.computeVertexNormals(); g.translate(0, f.line + 0.004, cz); list.push(paint(g, 1));
      g = new T.RingGeometry(0.96, 1.2, 32, 1); g.rotateX(-Math.PI / 2); p = g.attributes.position; for (i = 0; i < p.count; i++) { x = p.getX(i); z = p.getZ(i); var o = Math.hypot(x, z) > 1.1, e2 = o ? 0.35 + 0.65 * Math.max(0, z) * Math.max(0, z) : 0; if (o) { x /= 1.2; z /= 1.2; } p.setXYZ(i, x * (w + 0.016 + e2 * 0.03), -0.005 * e2, z * (l + 0.018 + e2 * 0.042)); } g.computeVertexNormals(); g.translate(0, f.line + 0.005, cz); list.push(paint(g, 0.92));
    } else if (kind === 'bike') {   // a cyclist's: longer than the head, higher in front than behind, three dark slots each side of a ridge
      // (rows run from the back to the front, at the very edges of the slots, so that those are cut clean)
      var U = [-1, -0.94, -0.82, -0.68, -0.52, -0.33, -0.17, 0, 0.17, 0.33, 0.52, 0.68, 0.82, 0.94, 1], n = 24, V = [], K = [], at = function (u, t) { var c = Math.sqrt(Math.max(0, 1 - u * u)), zz = -Math.cos(t), yy = Math.sin(t); return [u * (w + 0.022), f.line + 0.004 + Math.pow(c * yy, 0.85) * (h + 0.026) + (1 - c * yy) * c * zz * (zz > 0 ? 0.012 : 0.018), cz + c * zz * (l + 0.026) - 0.004]; };
      for (i = 0; i < U.length - 1; i++) for (var q = 0; q < n; q++) { var um = Math.abs(U[i] + U[i + 1]) / 2, a0 = q / n * Math.PI, a1 = (q + 1) / n * Math.PI, dark = (um > 0.17 && um < 0.33 || um > 0.52 && um < 0.68) && (q > 3 && q < 11 || q > 12 && q < 20) || q === 0 || q === n - 1, A = at(U[i], a0), B = at(U[i + 1], a0), D = at(U[i], a1), E = at(U[i + 1], a1); V.push.apply(V, [].concat(A, D, B, B, D, E)); for (var m = 0; m < 6; m++) K.push(dark ? 0.06 : 1, dark ? 0.06 : 1, dark ? 0.06 : 1); }
      g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); var nn = new Float32Array(V.length); for (i = 0; i < V.length; i += 3) { x = V[i] / Math.pow(w + 0.022, 2); y = Math.max(0, V[i + 1] - f.line - 0.004) / Math.pow(h + 0.026, 2); z = (V[i + 2] - cz) / Math.pow(l + 0.026, 2); var r1 = Math.hypot(x, y, z) || 1; nn[i] = x / r1; nn[i + 1] = y / r1; nn[i + 2] = z / r1; } g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
      list.push(g); [-1, 1].forEach(function (sd) { g = new T.BoxGeometry(0.003, 0.15, 0.012); g.rotateZ(sd * -0.13); g.rotateX(-0.1); g.translate(sd * (w - 0.004), f.line - 0.07, cz + 0.018); list.push(paint(g, 0.1)); });
    } else {
      var cap = kind === 'cap'; g = new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2); p = g.attributes.position;
      for (i = 0; i < p.count; i++) { x = p.getX(i); y = p.getY(i); z = p.getZ(i); var r = Math.hypot(x, z), q = r > 1e-4 ? Math.pow(r, cap ? 0.82 : 0.74) / r : 1; p.setXYZ(i, x * q * (w + (cap ? 0.002 : 0.008)), y * (h + (cap ? 0.004 : 0.044)), z * q * (l + (cap ? 0.002 : 0.008)) - (cap ? 0 : y * 0.018)); }
      g.computeVertexNormals(); g.translate(0, f.line - (cap ? 0.004 : 0.020), cz); list.push(paint(g, 1));
      if (!cap) { g = new T.CylinderGeometry(1, 1, 1, 28, 1, true); g.scale(w + 0.0105, 0.05, l + 0.0105); g.translate(0, f.line - 0.004, cz); list.push(paint(g, 1)); g = new T.TorusGeometry(1, 0.04, 6, 28); g.rotateX(Math.PI / 2); g.scale(w + 0.0085, 0.08, l + 0.0085); g.translate(0, f.line + 0.021, cz); list.push(paint(g, 0.9)); }
    }
    if (kind !== 'beanie' && kind !== 'hard' && kind !== 'bike') {   // the visor: a bent leaf, a few millimetres thick
      var long = kind === 'cap' ? 0.072 : 0.045, sh = new T.PlaneGeometry(2, 1, 16, 4); p = sh.attributes.position; var a, s;
      for (i = 0; i < p.count; i++) { a = p.getX(i) * 1.12; s = p.getY(i) + 0.5; var e = Math.sqrt(Math.max(0, 1 - Math.pow(p.getX(i), 2))); p.setXYZ(i, Math.sin(a) * (w + 0.002) * (1 - 0.06 * s), (-s * (kind === 'cap' ? 0.010 : 0.022) - 0.020 * a * a * (0.3 + s) * 0.8) * e, Math.cos(a) * (l + 0.002) + s * long * e); }
      sh.computeVertexNormals(); sh.translate(0, f.line + 0.004, cz); list.push(paint(sh, kind === 'cap' ? 0.85 : 0.25)); 
    }
    return (GEO[k] = join(list));
  }
  // what a body of the crowd has on its head by itself, for the shapes it has far away (js/crowd.js)
  C.hatOf = function (name) { var w = C.BODIES[name].wear; if (!w || !w.hat) return null; return { geometry: hatGeo(name, w.hat), at: fit(name).at, color: HATC[w.hat] || w.color || (w.hat === 'hard' ? '#e9e6dc' : '#26282c') }; };
  var HATC = { patrol: '#1b2230', door: '#121316' };
  function paint(g, k) { g = g.index ? g.toNonIndexed() : g; var n = g.attributes.position.count, c = new Float32Array(n * 3).fill(Math.min(1, k)); if (k === 5) for (var i = 0; i < n; i++) { c[i * 3] = 60; c[i * 3 + 1] = 30; c[i * 3 + 2] = 7; } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; }
  function join(L) { var n = 0, o = new T.BufferGeometry(); L.forEach(function (g) { n += g.attributes.position.count; }); ['position', 'normal', 'color'].forEach(function (k) { var a = new Float32Array(n * 3), i = 0; L.forEach(function (g) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }); o.setAttribute(k, new T.BufferAttribute(a, 3)); }); return o; }
  function onHead(a, m, lods) { var f = fit(a.body); m.quaternion.copy(f.q); m.userData.lods = lods; m.castShadow = true; a.bones.Head.add(m); return m; }
  // hair under a hat: what sticks up above the band is not drawn
  function hairOf(m, f, mode) {
    var k = m.uuid + f.at.y.toFixed(3) + mode; if (HAIRS[k]) return HAIRS[k]; var c = m.clone(), was = m.onBeforeCompile, cut = { value: f.at.y + (mode === 'ski' ? -9 : f.line - 0.006) }; c.defines = Object.assign({}, m.defines);
    c.onBeforeCompile = function (sh, r) { was.call(this, sh, r); sh.uniforms.uCut = cut; sh.vertexShader = 'varying float vHy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHy = position.y;'); sh.fragmentShader = 'varying float vHy; uniform float uCut;\n' + sh.fragmentShader.replace('void main() {', 'void main() { if (vHy > uCut) discard;'); };
    c.customProgramCacheKey = function () { return m.customProgramCacheKey() + '-hat'; }; return (HAIRS[k] = c);
  }

  // looks nobody is born with (C.readyLooks in chars.js has them built before they are seen)
  C.also = function (o) { return /^Hair/.test(o.name) ? [hairOf(o.material, { at: { y: 9 }, line: 0 }, 'hat')] : o.name === 'LOD1' ? [cloth('#223344')] : []; };

  // ------------------------------------------------------------------ glasses you can see through
  function glasses(a) {
    var f = fit(a.body), k = a.body + 'glasses'; if (!GEO[k]) {
      var hw = Math.abs(f.e[0]), L = [], I = []; [1, -1].forEach(function (s) {
        var R = [], i; for (i = 0; i < 28; i++) { var t = i / 28 * 6.2832, cx = Math.cos(t), cy = Math.sin(t), q = Math.pow(Math.pow(Math.abs(cx), 2.8) + Math.pow(Math.abs(cy), 2.8), -1 / 2.8), X = cx * q * 0.0255 + 0.002, Y = cy * q * 0.0185 - 0.003; R.push(new T.Vector3(s * (hw + X), Y, 0.021 - 5 * X * X - 0.1 * Math.max(0, X))); }
        L.push(paint(new T.TubeGeometry(new T.CatmullRomCurve3(R, true), 40, 0.0013, 5, true), 1)); var arm = new T.BoxGeometry(0.0026, 0.0045, 0.104); arm.rotateY(-s * 0.1); arm.translate(s * (hw + 0.0335), 0.005, -0.038); L.push(paint(arm, 1));
        var pl = new T.CircleGeometry(1, 28), p = pl.attributes.position; for (i = 1; i < p.count; i++) p.setXYZ(i, R[(i - 1) % 28].x, R[(i - 1) % 28].y, R[(i - 1) % 28].z); p.setXYZ(0, s * (hw + 0.002), -0.003, 0.0215); pl.computeVertexNormals(); I.push(paint(pl, 1));
      });
      var br = new T.BoxGeometry(Math.max(0.01, 2 * hw - 0.046), 0.003, 0.0028); br.translate(0, 0.003, 0.0205); L.push(paint(br, 1)); GEO[k] = [join(L), join(I)]; GEO[k].forEach(function (g) { g.translate(0, f.e[1], f.e[2]); });
    }
    frame = frame || new T.MeshStandardMaterial({ color: RP.col('#1c1714'), roughness: 0.35, metalness: 0.2 }); glass = glass || new T.MeshStandardMaterial({ color: RP.col('#dfe8ee'), roughness: 0.06, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide });
    return [onHead(a, new T.Mesh(GEO[k][0], frame), [1, 1, 0]), onHead(a, new T.Mesh(GEO[k][1], glass), [1, 0, 0])];
  }

  // ------------------------------------------------------------------ a backpack, made to measure
  // how the chest and the back run, in the rest pose, from the bone of the chest: columns of the body's own surface, 2 cm apart in height, at the middle and where the straps lie
  var SX = 0.092, packMat = null;
  function torso(name) {
    var tpl = C.template(name), b = null, v = new T.Vector3(), o = { zb: [], sf: [], sb: [], top: 0, skin: [] }; tpl.updateMatrixWorld(true); tpl.traverse(function (q) { if (q.name === 'spine_03') b = q; }); var at = o.at = b.getWorldPosition(new T.Vector3());
    var nk = null; tpl.traverse(function (q) { if (q.name === 'neck_01') nk = q; }); var ny = nk.getWorldPosition(new T.Vector3()).y - at.y; o.neck = ny;
    tpl.traverse(function (m) {
      if (!m.isSkinnedMesh || /^(Hair|Face|Eye|Mask)/.test(m.name) || m.userData.lods && !m.userData.lods[0]) return; var P = m.geometry.attributes.position; for (var i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix).sub(at); var x = Math.abs(v.x), k = Math.round((v.y + 0.6) / 0.02); if (Math.abs(x - SX) < 0.05 && v.y < ny + 0.05 && v.y > -0.4) o.skin.push([v.x, v.y, v.z, m, i]); if (v.y > ny + 0.03 || v.y < -0.45) continue; if (x < 0.11) o.zb[k] = Math.min(o.zb[k] == null ? 9 : o.zb[k], v.z);
        if (Math.abs(x - SX) < 0.022) { o.sf[k] = Math.max(o.sf[k] == null ? -9 : o.sf[k], v.z); o.sb[k] = Math.min(o.sb[k] == null ? 9 : o.sb[k], v.z); if (v.y < ny + 0.01) o.top = Math.max(o.top, v.y); }
      }
    }); return o;
  }
  function near(A, y, d) { var k = Math.round((y + 0.6) / 0.02), i; for (i = 0; i < 6; i++) { if (A[k - i] != null) return A[k - i]; if (A[k + i] != null) return A[k + i]; } return d; }
  // a soft box: a ball pressed into one, a little fuller at the bottom
  function soft(w, h, d, nx, ny, k) { var g = new T.SphereGeometry(1, nx, ny), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = function (a) { return Math.sign(a) * Math.pow(Math.abs(a), k); }; p.setXYZ(i, f(x) * w / 2 * (1 - 0.07 * y), f(y) * h / 2, f(z) * d / 2 * (1 - 0.12 * y)); } g.computeVertexNormals(); return g; }
  // (the highest within 3 cm: the shirt has few points, and must not come through between two of them)
  function front(A, y, d) { return Math.max(near(A, y - 0.03, d), near(A, y - 0.015, d), near(A, y, d), near(A, y + 0.015, d), near(A, y + 0.03, d)); }
  function packGeo(name) {
    var k = name + 'pack'; if (GEO[k]) return GEO[k]; var o = torso(name), L = [], y1 = o.neck - 0.035, h = 0.42, zb = 9, y, g; for (y = y1 - h; y < y1; y += 0.02) zb = Math.min(zb, near(o.zb, y, -0.12)); zb += 0.012;
    g = soft(0.29, h, 0.17, 16, 12, 0.5); g.translate(0, y1 - h / 2, zb - 0.085); L.push(paint(g, 1)); g = soft(0.23, h * 0.5, 0.075, 12, 8, 0.5); g.translate(0, y1 - h * 0.69, zb - 0.172); L.push(paint(g, 0.86));
    g = new T.BoxGeometry(0.17, 0.006, 0.004); g.translate(0, y1 - h * 0.5, zb - 0.206); L.push(paint(g, 0.12)); g = new T.TorusGeometry(0.03, 0.006, 5, 10, Math.PI); g.translate(0, y1 - 0.004, zb - 0.05); L.push(paint(g, 0.3));
    [-1, 1].forEach(function (s) {   // over the shoulder, down the chest, back under the arm
      var P = [], t, V = [], i, top = o.top + 0.009, zm = (front(o.sf, o.top - 0.03, 0.03) + near(o.sb, o.top - 0.03, -0.08)) / 2;
      P.push([SX, y1 - 0.05, near(o.sb, y1 - 0.05, -0.1) - 0.012]); P.push([SX, o.top - 0.022, near(o.sb, o.top - 0.022, -0.09) - 0.008]); P.push([SX, top, zm]); P.push([SX, o.top - 0.022, front(o.sf, o.top - 0.022, 0.02) + 0.009]);
      for (t = 1; t < 5; t++) { y = o.top - 0.022 - t * 0.055; P.push([SX + t * 0.004, y, front(o.sf, y, 0.08) + 0.010]); } y -= 0.05; P.push([SX + 0.045, y, front(o.sf, y, 0.08) - 0.004]); P.push([SX + 0.075, y - 0.03, 0.0]); P.push([0.13, y - 0.05, zb - 0.03]);
      var c = new T.CatmullRomCurve3(P.map(function (q) { return new T.Vector3(q[0] * s, q[1], q[2]); })), n = 22, a = c.getPoints(n), w = 0.021; for (i = 0; i < n; i++) { var A = a[i], B = a[i + 1], q = w * (i > n * 0.72 ? 0.5 : 1), r = w * (i + 1 > n * 0.72 ? 0.5 : 1); [[A, -q], [B, -r], [B, r], [A, -q], [B, r], [A, q]].forEach(function (e) { V.push(e[0].x + e[1], e[0].y, e[0].z); }); }
      g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); L.push(paint(g, 0.42));
    });
    // the pack goes with the bone of the chest, each point of a strap with the nearest point of the shirt
    var bag = L.slice(0, 4).reduce(function (n, q) { return n + q.attributes.position.count; }, 0), body = o.skin[0][3], sp = body.skeleton.bones.findIndex(function (q) { return q.name === 'spine_03'; }); g = join(L); var p = g.attributes.position, N = p.count, si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), v = new T.Vector3(), inv = body.bindMatrix.clone().invert();
    for (var j = 0; j < N; j++) {
      if (j < bag) { si[j * 4] = sp; sw[j * 4] = 1; } else { var best = null, d = 9, X0 = p.getX(j), Y0 = p.getY(j), Z0 = p.getZ(j); o.skin.forEach(function (e) { var u = (e[0] - X0) * (e[0] - X0) + (e[1] - Y0) * (e[1] - Y0) + (e[2] - Z0) * (e[2] - Z0); if (u < d) { d = u; best = e; } }); var A0 = best[3].geometry.attributes.skinIndex, A1 = best[3].geometry.attributes.skinWeight, i0 = best[4], S0 = [A0.getX(i0), A0.getY(i0), A0.getZ(i0), A0.getW(i0)], W0 = [A1.getX(i0), A1.getY(i0), A1.getZ(i0), A1.getW(i0)], sum = W0[0] + W0[1] + W0[2] + W0[3] || 1; for (var e4 = 0; e4 < 4; e4++) { si[j * 4 + e4] = S0[e4]; sw[j * 4 + e4] = W0[e4] / sum; } }
      v.fromBufferAttribute(p, j).add(o.at).applyMatrix4(inv); p.setXYZ(j, v.x, v.y, v.z);
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); return (GEO[k] = g);
  }
  function cloth(hex) { var m = new T.MeshStandardMaterial({ color: RP.col(hex), vertexColors: true, roughness: 0.86, metalness: 0, side: T.DoubleSide }); m.onBeforeCompile = function () {}; m.customProgramCacheKey = function () { return 'gb-pack'; }; return RP.Through.on(m); }
  AP.backpack = function (hex) {
    if ((this._packHex || null) === (hex || null)) return; this._packHex = hex || null; if (this._pack) { this._pack.parent && this._pack.parent.remove(this._pack); this._pack = null; } if (!hex || !C.template(this.body) || !this.bones.spine_03) return; var on = null; this.model.traverse(function (q) { if (!on && q.isSkinnedMesh && !/^(Hair|Face|Eye|Mask|Pack)/.test(q.name)) on = q; }); if (!on) return;
    packMat = packMat || {}; var g = packGeo(this.body), m = this._pack = new T.SkinnedMesh(g, packMat[hex] || (packMat[hex] = cloth(hex))); m.name = 'Pack'; m.bind(on.skeleton, on.bindMatrix); m.frustumCulled = false; m.position.copy(on.position); m.quaternion.copy(on.quaternion); m.scale.copy(on.scale); m.castShadow = m.receiveShadow = true; on.parent.add(m);
  };

  // ------------------------------------------------------------------ on and off
  function off(a) { (a._worn || []).forEach(function (m) { if (m.parent) m.parent.remove(m); var i = a.meshes.indexOf(m); if (i >= 0) a.meshes.splice(i, 1); }); a._worn = []; a.meshes.forEach(function (m) { if (m._hair) { m.material = m._hair; m._hair = null; } }); }
  function put(a) {
    off(a); var w = a.worn, L = [], hex = w.color || '#26282c', f; if (!C.template(a.body) || !C.template(a.body).userData.eyes) return; f = fit(a.body);
    if (w.mask && CUT[w.mask]) L = L.concat(mask(a, w.mask, hex));
    if (w.hat) { var hm = HATM[w.hat + hex] = HATM[w.hat + hex] || new T.MeshStandardMaterial({ color: RP.col(HATC[w.hat] || (w.hat === 'hard' && !w.color ? '#e9e6dc' : hex)), vertexColors: true, roughness: HATC[w.hat] ? 0.7 : w.hat === 'hard' || w.hat === 'bike' ? 0.38 : 0.95, side: T.DoubleSide }); L.push(onHead(a, new T.Mesh(hatGeo(a.body, w.hat), hm), [1, 1, 1])); }
    if (w.glasses === 'clear') L = L.concat(glasses(a)); else if (w.glasses) L.push(C.darkGlasses(a));
    if (w.mask === 'ski' || w.hat) a.meshes.forEach(function (m) { if (/^Hair/.test(m.name)) { m._hair = m.material; m.material = hairOf(m.material, f, w.mask === 'ski' ? 'ski' : 'hat'); } });
    a._worn = L; L.forEach(function (m) { if (a.meshes.indexOf(m) < 0) a.meshes.push(m); m.visible = !!m.userData.lods[a.lodLevel]; });
  }
  C.OUTFITS = { mara: { own: 'mara', suit: 'mara_suit', guard: 'mara_guard', works: 'mara_works' }, jonah: { own: 'jonah', suit: 'jonah_suit', guard: 'jonah_guard', works: 'jonah_works' } };
  function whose(body) { return body.split('_')[0]; }
  C.fetchOutfit = function (who, outfit) { var O = C.OUTFITS[who], n = O && O[outfit]; return n ? C.fetch(n) : Promise.reject(new Error('no outfit ' + outfit + ' for ' + who)); };
  AP.wear = function (w) {
    var a = this, now = a.worn = a.worn || {}, k; w = w || {}; for (k in w) if (k !== 'outfit') now[k] = w[k];
    if (w.outfit !== undefined) {
      var want = a._outfit = w.outfit || 'own', who = whose(a._awaits || a.body); return C.fetchOutfit(who, want).then(function (n) { if (a._outfit !== want || a.gone) return a; if (a._awaits) { a._awaits = n; a._come(n); } now.outfit = want; if (a.body !== n) { off(a); a.dress(n); } put(a); return a; });
    }
    put(a); return Promise.resolve(a);
  };
})();
