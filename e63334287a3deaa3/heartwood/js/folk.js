/*
 * Idle Woodshop Tycoon's people and pets, made with craft.js: the lumberjack, the crew, the customers, and the animals from the
 * shop. Friendly and toy-like, with big round heads so faces read from the camera up above, but properly dressed: a
 * flannel shirt with a collar and rolled sleeves, jeans turned up over laced boots, a backpack with a bedroll, hair and
 * beards in locks, hands with fingers.
 *
 * M.person(look) and M.pet(o) keep the pivots world.js and M.animPerson turn (body, head, arms, legs, back, axe, phone;
 * for a pet body, head, tail, legs) in the same places as always. Every shape is made once and shared; what a person owns
 * is their colours, and M.refold(g) hands those on to the next one when they leave.
 */
(function () {
  'use strict';
  var HW = window.HW, M = HW.Models, C = HW.Craft, TAU = Math.PI * 2;
  function lite() { return !!HW.lite; }
  var SHAPE = {}, SPARE = {};
  function put(to, own, key, pal, draw, o) {
    var sh = SHAPE[key]; if (!sh) { sh = SHAPE[key] = C(); draw(sh); }
    var f = SPARE[key] && SPARE[key].pop(); o = o || {}; o.geo = f ? sh.repaint(f, pal) : sh.geo(pal); own.push([key, o.geo]);
    var m = sh.mesh(o); to.add(m); return m;
  }
  function refold(g) { var f = g.userData.skins; if (!f) return; if (g.userData.whole) g.userData.whole.skeleton.dispose(); f.forEach(function (q) { (SPARE[q[0]] || (SPARE[q[0]] = [])).push(q[1]); }); g.userData.skins = null; }
  function mix(a, b, k) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(); }
  function dark(c, k) { return '#' + new THREE.Color(c).multiplyScalar(k).getHexString(); }

  /* A WHOLE PERSON IN ONE DRAW. The parts that move (legs, head, arms, axe) stay as they are and are posed as always, but they
     are only bones now: the shapes on them are joined into one skinned mesh, each corner following its own part. People built
     from the same pieces share the joined shape, whatever they wear; only the colours are their own. aKind says how a corner is
     lit: x woven (the shirt's check), y never in shade (faces: a wide brim would turn them dark), z no light at all (eyes),
     w shines with the outfit's glow. */
  var WHOLE = {}, CLOTH = {}, NOT = new THREE.Matrix4(), shade = null;
  // each corner follows one part, so read one bone for it and not three.js's usual four
  function oneBone(s) {
    s.vertexShader = s.vertexShader.replace('#include <skinbase_vertex>', 'mat4 boneM = bindMatrixInverse * getBoneMatrix(skinIndex.x);').replace('#include <skinnormal_vertex>', 'objectNormal = mat3(boneM) * objectNormal;')
      .replace('#include <skinning_vertex>', 'transformed = (boneM * vec4(transformed, 1.0)).xyz;');
  }
  function lit(s) {
    oneBone(s);
    s.vertexShader = 'attribute vec4 aKind;\nvarying vec4 vKind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKind = aKind;');
    s.fragmentShader = 'varying vec4 vKind;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#ifdef USE_MAP\n diffuseColor.rgb *= mix(vec3(1.0), texture2D(map, vMapUv).rgb, vKind.x);\n#endif')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = emissive * vKind.w + diffuseColor.rgb * vKind.z;\n diffuseColor.rgb *= 1.0 - vKind.z;')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/receiveShadow/g, '(receiveShadow && vKind.y < 0.5)'));
  }
  function cloth(map, glow) {
    var k = (map ? map.name : '') + glow; if (CLOTH[k]) return CLOTH[k];
    var m = CLOTH[k] = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: HW.grad, map: map || null }); if (glow) m.emissive.copy(C.lin(glow));
    m.onBeforeCompile = lit; return m;
  }
  // parts: [{ key, sh, bone, z, kind: [woven, face, unlit, glow] }]
  function join(parts) {
    var key = parts.map(function (p) { return [p.key, p.bone, p.z, p.kind.join('')].join(':'); }).join('|'), w = WHOLE[key]; if (w) return w;
    var pos = [], nor = [], uv = [], bone = [], kind = [], ix = [], at = 0; w = WHOLE[key] = { key: 'whole ' + key, parts: [] };
    parts.forEach(function (p) {
      var f = p.sh.done(), n = f.pos.count, i, P = f.pos.array, N = f.nor.array;
      for (i = 0; i < n; i++) {
        pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2] + p.z); nor.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); uv.push(f.uv ? f.uv.array[i * 2] : 0, f.uv ? f.uv.array[i * 2 + 1] : 0);
        bone.push(p.bone, 0, 0, 0); kind.push(p.kind[0] * 255, p.kind[1] * 255, p.kind[2] * 255, p.kind[3] * 255);
      }
      for (i = 0; i < f.idx.count; i++) ix.push(at + f.idx.array[i]);
      w.parts.push([p.sh, at * 3, (at + n) * 3]); at += n;
    });
    var one = new Uint8Array(at * 4); for (var j = 0; j < at; j++) one[j * 4] = 255;
    w.n = at; w.has = { position: new THREE.Float32BufferAttribute(pos, 3), normal: new THREE.Float32BufferAttribute(nor, 3), uv: new THREE.Float32BufferAttribute(uv, 2), aKind: new THREE.BufferAttribute(new Uint8Array(kind), 4, true),
      skinIndex: new THREE.BufferAttribute(new Uint8Array(bone), 4), skinWeight: new THREE.BufferAttribute(one, 4, true) };
    w.idx = new THREE.BufferAttribute(new Uint16Array(ix), 1); return w;
  }
  function whole(g, own, parts, bones, pal, map, glow) {
    var w = join(parts), f = SPARE[w.key] && SPARE[w.key].pop();
    if (!f) { f = new THREE.BufferGeometry(); for (var k in w.has) f.setAttribute(k, w.has[k]); f.setIndex(w.idx); f.setAttribute('color', new THREE.BufferAttribute(new Float32Array(w.n * 3), 3)); }
    var col = f.attributes.color; w.parts.forEach(function (p) { p[0].paint(pal, col.array.subarray(p[1], p[2])); }); col.needsUpdate = true; own.push([w.key, f]);
    var sk = new THREE.SkinnedMesh(f, cloth(map, glow)); sk.bind(new THREE.Skeleton(bones, bones.map(function () { return NOT; })), NOT); sk.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2);
    if (!shade) { shade = new THREE.MeshDepthMaterial(); shade.onBeforeCompile = oneBone; }
    sk.customDepthMaterial = shade; sk.castShadow = sk.receiveShadow = true; g.add(sk); return sk;
  }

  // flannel: two colours woven, with a pale thread
  var PLAID = {};
  function plaid(base, line) {
    var key = base + line; if (PLAID[key]) return PLAID[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var x = cv.getContext('2d'), i;
    x.fillStyle = base; x.fillRect(0, 0, 64, 64);
    x.globalAlpha = 0.5; x.fillStyle = line; x.fillRect(0, 18, 64, 18); x.fillRect(18, 0, 18, 64);
    x.globalAlpha = 0.3; x.fillStyle = '#ffffff'; x.fillRect(0, 52, 64, 3); x.fillRect(52, 0, 3, 64); x.globalAlpha = 0.4; x.fillStyle = line; x.fillRect(0, 44, 64, 2); x.fillRect(44, 0, 2, 64);
    x.globalAlpha = 0.09; x.strokeStyle = '#000000'; x.lineWidth = 1; for (i = -64; i < 64; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); }
    var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding;
    t.name = key; return (PLAID[key] = t);
  }

  // ---------------------------------------------------------------- the pieces
  function leg(b) {
    var f = lite(), n = f ? 6 : 9;
    b.tube([[0, 0.04, 0, 0.145, 0.86], [0, -0.16, 0.005, 0.136, 1], [0, -0.4, 0, 0.118, 0.92]], n, { c: '$pants', open: true });
    b.lathe([[0.112, -0.44, 0.9], [0.138, -0.43], [0.14, -0.365, 1.08], [0.118, -0.35, 0.9]], n, { c: '$turn' });   // jeans turned up
    b.lathe([[0.116, -0.56, 0.8], [0.108, -0.46], [0.115, -0.405, 1.05], [0.09, -0.4, 0.7]], n, { c: '$boots' });
    b.ball(0.118, 0.095, 0.2, { y: -0.535, z: 0.075, seg: f ? 6 : 9, rows: f ? 4 : 5, c: '$boots', kf: function (x, y, z) { return z > 0.5 ? 1.12 : 0.94 + 0.08 * y; } });
    b.lathe([[0.112, -0.62], [0.122, -0.6], [0.118, -0.565, 1.1], [0.09, -0.56]], f ? 7 : 10, { z: 0.07, sz: 1.72, c: '#3a2c2a' });
    if (!f) [-0.46, -0.5].forEach(function (y, i) { b.box(0.1, 0.018, 0.02, { y: y, z: 0.115 + i * 0.045, rx: -0.6, r: 0, c: '#f3d9a4' }); });
  }
  function shirtBody(b) {
    // the shirt, wider at the chest, tucked in at the belt. (the wrap is set so a woven check comes out square)
    b.lathe([[0.3, 0.72, 0.78], [0.335, 0.79, 0.92], [0.362, 0.93, 1], [0.374, 1.06, 1.03], [0.352, 1.2, 1.05], [0.27, 1.3, 1], [0.16, 1.365, 0.86], [0, 1.37, 0.8]], lite() ? 10 : 16, { sz: 0.78, sx: 1, c: '$shirt', uv: 5, vv: 2.25, a0: Math.PI, a1: 3 * Math.PI });
  }
  function bodyBits(look) {
    return function (b) {
      var f = lite(), n = f ? 10 : 16;
      b.ball(0.3, 0.17, 0.235, { y: 0.67, seg: f ? 8 : 12, rows: 5, top: 0.9, c: '$pants', k: 0.95 });
      b.lathe([[0.31, 0.7, 0.8], [0.34, 0.715], [0.34, 0.765, 1.1], [0.315, 0.78, 0.9]], f ? 10 : 14, { sz: 0.79, c: '#4a2f1a' });
      b.box(0.11, 0.085, 0.03, { y: 0.74, z: 0.272, r: 0.012, c: '#ffd23f' }).box(0.055, 0.035, 0.034, { y: 0.74, z: 0.273, r: 0, c: '#4a2f1a' });
      if (!f) [-1, 1].forEach(function (s) { b.box(0.035, 0.075, 0.025, { x: s * 0.19, y: 0.74, z: 0.238, ry: s * 0.6, r: 0, c: '$pants', k: 0.85 }); });
      var st = look.style;
      if (look.noPack && st === 1) {   // a hoodie: a hood lying on the back, a pouch, two strings
        b.tube([[0.2, 1.3, 0.12, 0.05], [0.23, 1.33, -0.06, 0.085], [0.12, 1.31, -0.2, 0.1], [-0.12, 1.31, -0.2, 0.1], [-0.23, 1.33, -0.06, 0.085], [-0.2, 1.3, 0.12, 0.05]], f ? 5 : 8, { c: '$shirt2' });
        b.box(0.34, 0.16, 0.05, { y: 0.88, z: 0.265, rx: -0.06, r: 0.03, c: '$shirt2' });
        [-0.06, 0.06].forEach(function (x) { b.tube([[x, 1.3, 0.21, 0.012], [x * 1.2, 1.2, 0.275, 0.012], [x * 1.3, 1.1, 0.29, 0.012]], 4, { c: '#ffffff' }); });
      } else if (look.noPack && st === 2) {   // an open jacket over a pale tee
        b.grid(4, 4, function (u, v) { var a = (u - 0.5) * 0.7, y = 0.79 + v * 0.5, R = [0.345, 0.375, 0.386, 0.36, 0.27][Math.round(v * 4)]; return [Math.sin(a) * R * (1 - v * 0.45), y, Math.cos(a) * R * 0.79, 1]; }, { c: '#fff6e6' });
        [-1, 1].forEach(function (s) { b.strap([[s * 0.13, 0.79, 0.262], [s * 0.125, 1.0, 0.292], [s * 0.1, 1.17, 0.27], [s * 0.1, 1.31, 0.17]], 0.06, 0.02, { c: '$shirt2' }); });
      } else {
        // a collar, a button band and a pocket
        [-1, 1].forEach(function (s) { b.grid(3, 2, function (u, v) { var a = s * (0.28 + u * 2.6), R = 0.185 + v * 0.055; return [Math.sin(a) * R, 1.375 - v * 0.06 - (1 - u) * 0.02, Math.cos(a) * R * 0.86, 0.95 + v * 0.12]; }, { c: '$shirt2', two: true }); });
        if (!look.apron && !look.bib) {
          b.strap([[0, 0.79, 0.262], [0, 0.95, 0.288], [0, 1.1, 0.292], [0, 1.24, 0.236], [0, 1.31, 0.176]], 0.055, 0.014, { c: '$shirt2' });
          if (!f) { [0.86, 1.0, 1.13].forEach(function (y) { b.box(0.03, 0.03, 0.012, { y: y, z: y === 1.13 ? 0.3 : y === 1 ? 0.305 : 0.293, rz: 0.785, r: 0, c: '#fff6e0' }); }); if (!look.badge) b.box(0.11, 0.105, 0.02, { x: -0.175, y: 1.1, z: 0.262, ry: -0.42, rx: -0.05, r: 0.01, c: '$shirt2' }); }
        }
      }
      if (look.apron) {
        // a canvas apron: a bib, a skirt, a pocket with a pencil, tied behind
        b.grid(6, 5, function (u, v) { var wv = v > 0.55 ? 0.72 : 1, a = (u - 0.5) * 1.75 * wv, y = 0.56 + v * 0.66, R = (0.385 + 0.012 * Math.sin(v * 3)) * (v < 0.3 ? 1.02 : 1); return [Math.sin(a) * R, y, Math.cos(a) * R * 0.82 + 0.012, 0.88 + 0.16 * v]; }, { c: '$apron', two: true });
        [-1, 1].forEach(function (s) { b.strap([[s * 0.13, 1.2, 0.27], [s * 0.15, 1.32, 0.16], [s * 0.13, 1.36, 0.0]], 0.045, 0.016, { c: '$apron2' }); });
        b.box(0.24, 0.13, 0.025, { y: 0.86, z: 0.33, r: 0.012, c: '$apron2' }); if (!f) b.box(0.018, 0.13, 0.018, { x: 0.05, y: 0.94, z: 0.332, r: 0.005, c: '#ffb21f' });
      }
      if (look.bib) {
        b.grid(4, 4, function (u, v) { var a = (u - 0.5) * (1.2 - v * 0.25), y = 0.76 + v * 0.42, R = 0.392; return [Math.sin(a) * R, y, Math.cos(a) * R * 0.8, 0.92 + 0.12 * v]; }, { c: '$bib', two: true });
        b.box(0.2, 0.13, 0.026, { y: 1.02, z: 0.318, r: 0.012, c: '$bib2' });
        [-1, 1].forEach(function (s) { b.strap([[s * 0.17, 1.12, 0.292], [s * 0.18, 1.25, 0.225], [s * 0.18, 1.34, 0.06], [s * 0.17, 1.3, -0.12], [s * 0.14, 1.1, -0.27], [s * 0.11, 0.8, -0.27]], 0.075, 0.022, { c: '$bib' }); b.ball(0.034, 0.034, 0.02, { x: s * 0.17, y: 1.14, z: 0.312, seg: 7, rows: 4, c: '#ffd23f' }); });
      }
      if (look.pack0) [-1, 1].forEach(function (s) { b.strap([[s * 0.2, 0.86, 0.255], [s * 0.2, 1.06, 0.272], [s * 0.2, 1.22, 0.215], [s * 0.2, 1.325, 0.07], [s * 0.19, 1.3, -0.1], [s * 0.17, 1.12, -0.25]], 0.062, 0.022, { c: '#5b3a22' }); if (!f) b.box(0.075, 0.05, 0.02, { x: s * 0.2, y: 1.05, z: 0.3, r: 0, c: '#ffd23f' }); });
      if (look.badge) b.slab(C.star(5, 0.075, 0.036), 0.025, { x: 0.15, y: 1.12, z: 0.292, ry: 0.32, r: 0.01, c: '$badge' });
      if (look.cape) b.ball(0.062, 0.062, 0.035, { y: 1.315, z: 0.235, seg: 9, rows: 6, c: '$badge' });
    };
  }
  function cape(b) {
    b.grid(lite() ? 8 : 14, 7, function (u, v) { var a = (u - 0.5) * 2, w = 0.31 + v * 0.25, fold = Math.sin(u * 22) * 0.028 * v; return [a * w, 1.345 - v * 1.1, -0.15 - Math.sqrt(1 - a * a * 0.8) * 0.12 - v * 0.2 + fold, 1.1 - 0.3 * v + (Math.cos(u * 22) > 0 ? 0.06 : -0.06)]; }, { c: '$cape', two: true });
    b.tube([[0.31, 1.3, -0.08, 0.045], [0.24, 1.36, -0.17, 0.06], [0, 1.37, -0.24, 0.065], [-0.24, 1.36, -0.17, 0.06], [-0.31, 1.3, -0.08, 0.045]], 7, { c: '$cape' });
  }
  function sleeve(kind) {
    return function (b) {   // kind: 'roll' (rolled up), 'tee' (short), 'long' (down to the wrist)
      var n = lite() ? 6 : 9, e = kind === 'tee' ? -0.17 : kind === 'long' ? -0.38 : -0.26;
      b.tube([[0, 0.03, 0, 0.1, 1], [0, -0.05, 0, 0.122, 1.03], [0, (e - 0.05) / 2, 0, 0.116, 1], [0, e, 0, kind === 'long' ? 0.088 : 0.112, 0.92]], n, { c: '$shirt', uv: 2, vv: 1 });
      if (kind !== 'tee') b.lathe([[0.07, e - 0.045, 0.7], [0.115, e - 0.04, 0.95], [0.122, e + 0.02, 1.08], [0.1, e + 0.035, 0.9]], n, { c: '$shirt2', s: kind === 'long' ? 0.86 : 1, y: kind === 'long' ? -0.055 : 0 });
    };
  }
  function hand(side, from) {
    return function (b) {
      var f = lite(), n = f ? 6 : 8;
      b.tube([[0, from, 0, 0.074, 0.84], [0, -0.33, 0, 0.07, 0.95], [0, -0.41, 0, 0.058, 1]], n, { c: '$skin', open: true });
      b.ball(0.078, 0.092, 0.062, { y: -0.47, seg: n, rows: 5, c: '$skin' });
      b.tube([[side * -0.03, -0.44, 0.045, 0.03], [side * -0.035, -0.48, 0.09, 0.026], [side * -0.02, -0.525, 0.1, 0.02]], 5, { c: '$skin', pt: true, open: 1 });   // the thumb, at the front
      if (f) b.ball(0.07, 0.05, 0.055, { y: -0.545, z: 0.01, seg: 6, rows: 4, c: '$skin', k: 0.95 });
      else for (var i = 0; i < 4; i++) { var z = 0.042 - i * 0.028; b.tube([[0.004, -0.52, z, 0.0195], [side * -0.012, -0.565, z + 0.004, 0.0185], [side * -0.034, -0.59, z + 0.006, 0.016]], 4, { pt: true, open: 1, c: '$skin', k: 0.95 + 0.04 * (i % 2) }); }
    };
  }
  function face(beard) {
    return function (b) {
      var n = lite() ? 10 : 15, f = lite();
      // a round head, a little fuller at the cheeks and flatter at the front
      b.ball(0.36, 0.35, 0.34, { seg: n, rows: lite() ? 7 : 10, c: '$skin', df: function (x, y, z) { return 1 + (y < 0.1 && y > -0.75 ? 0.035 * Math.abs(x) : 0) - (z > 0.75 ? 0.02 : 0); }, kf: function (x, y) { return y < -0.45 ? 0.88 : 1; } });
      [-1, 1].forEach(function (s) {
        b.ball(0.055, 0.082, 0.05, { x: s * 0.355, y: -0.02, z: 0.0, ry: s * 0.35, seg: 7, rows: 5, c: '$skin' }); if (!f) b.ball(0.03, 0.048, 0.03, { x: s * 0.385, y: -0.02, z: 0.02, seg: 5, rows: 3, c: '$skin2' });
        b.ball(0.066, 0.043, 0.02, { x: s * 0.205, y: -0.095, z: 0.268, ry: s * 0.6, rx: 0.15, seg: 7, rows: 3, c: '$blush' });
        b.tube([[s * 0.185, 0.125, 0.285, 0.013], [s * 0.125, 0.15, 0.312, 0.02], [s * 0.06, 0.132, 0.33, 0.014]], 4, { c: '$brow', pt: true });
        b.ball(0.081, 0.034, 0.04, { x: s * 0.125, y: 0.078, z: 0.298, rz: s * -0.06, seg: 8, rows: 4, c: '$skin' });   // the eyelid
      });
      b.ball(0.058, 0.05, 0.056, { y: -0.045, z: 0.345, seg: 7, rows: 5, c: '$nose' });
      if (beard) {
        // a full beard in locks, up into the sideburns, and a curled moustache
        var q = f ? 11 : 22;
        b.ball(0.335, 0.235, 0.285, { y: -0.19, z: 0.055, seg: q, rows: f ? 5 : 6, top: 0.95, c: '$beard', df: function (x, y, z) { var a = Math.atan2(x, z); return z < -0.35 ? 0.86 : 1 + (y < -0.1 ? 0.055 * Math.cos(a * 11) : 0.02 * Math.cos(a * 11)) + (y < -0.6 ? 0.07 : 0); }, kf: function (x, y, z) { return 0.94 + 0.1 * Math.cos(Math.atan2(x, z) * 11) - (y < -0.6 ? 0.12 : 0); } });
        [-1, 1].forEach(function (s) { b.tube([[s * 0.005, -0.112, 0.352, 0.026], [s * 0.07, -0.135, 0.345, 0.034], [s * 0.135, -0.13, 0.31, 0.024], [s * 0.17, -0.1, 0.29, 0.008]], 5, { c: '$beard', k: 1.12, pt: true }); b.strap([[s * 0.335, -0.14, 0.1], [s * 0.355, 0.0, 0.085], [s * 0.345, 0.13, 0.08]], 0.09, 0.012, { c: '$beard', ax: [0, 0, -s] }); });
      }
    };
  }
  function eyes(beard) {
    return function (b) {
      [-1, 1].forEach(function (s) {
        var x = s * 0.125, n = lite() ? 7 : 10;
        b.ball(0.073, 0.082, 0.035, { x: x, y: 0.025, z: 0.3, seg: n, rows: 4, c: '#ffffff' });
        b.ball(0.05, 0.06, 0.02, { x: x * 0.97, y: 0.014, z: 0.324, seg: n, rows: 4, c: '$eye' });
        b.ball(0.033, 0.042, 0.02, { x: x * 0.97, y: 0.012, z: 0.332, seg: 8, rows: 4, c: '#1c1622' });
        b.ball(0.016, 0.016, 0.01, { x: x * 0.97 + 0.018, y: 0.04, z: 0.348, seg: 5, rows: 3, c: '#ffffff' });
      });
      if (beard) b.ball(0.05, 0.018, 0.02, { y: -0.168, z: 0.345, seg: 8, rows: 4, c: '#a8433c' });
      else { b.tube([[-0.075, -0.125, 0.322, 0.01], [-0.04, -0.158, 0.332, 0.015], [0, -0.168, 0.334, 0.017], [0.04, -0.158, 0.332, 0.015], [0.075, -0.125, 0.322, 0.01]], 4, { c: '#8a3a34', pt: true }); }
    };
  }
  // what shows below a hat: hair round the back and sides
  function nape(b, len) {
    b.grid(lite() ? 9 : 15, 3, function (u, v) {   // it starts behind the ears and is longest at the nape
      var a = 1.32 + u * (TAU - 2.64), k = Math.sin(u * Math.PI), lo = 0.03 - (0.17 + (len || 0)) * Math.min(1, k * 1.5), y = lo + (0.21 - lo) * v, w = 1 + 0.012 * Math.cos(a * 13), R = (v === 0 ? 0.35 : v === 1 ? 0.35 : 0.376) * w;
      return [Math.sin(a) * R, y, Math.cos(a) * R * 0.95, 0.88 + 0.1 * v + 0.07 * Math.cos(a * 13)];
    }, { c: '$hair' });
  }
  function lock(b, p, k) { b.tube(p, 5, { c: '$hair', k: k || 1, pt: true }); }
  var HAIR = {
    short: function (b) {   // brushed forward, a tuft up front
      b.ball(0.378, 0.33, 0.362, { y: 0.075, z: -0.035, rx: -0.3, seg: lite() ? 10 : 18, rows: 6, bot: 1.75, c: '$hair', df: function (x, y, z) { return 1 + 0.02 * Math.cos(Math.atan2(x, z) * 9); }, kf: function (x, y, z) { return 0.94 + 0.1 * Math.cos(Math.atan2(x, z) * 9) + 0.08 * y; } }); nape(b);
      [[-0.2, 0.07], [-0.07, 0.11], [0.08, 0.1], [0.21, 0.05]].forEach(function (q, i) { lock(b, [[q[0] * 0.7, 0.34, 0.14, 0.085], [q[0], 0.28, 0.27, 0.07], [q[0] * 1.15 + 0.02, 0.19 - q[1] * 0.3, 0.325, 0.03]], 1 + (i % 2) * 0.08); });
    },
    curly: function (b) { nape(b); b.ball(0.372, 0.33, 0.355, { y: 0.07, z: -0.04, rx: -0.32, seg: 12, rows: 7, bot: 1.7, c: '$hair', k: 0.8 }); var r = C.rng(8), P = C.spots(lite() ? 22 : 34, r), B = P.filter(function (p) { return p[1] > -0.35 && (p[2] < 0.35 || p[1] > 0.62); }).map(function (p) { return [p[0] * 0.33, 0.07 + p[1] * 0.31, p[2] * 0.31 - 0.03]; }); B.forEach(function (p, i) { b.ball(0.105, 0.105, 0.105, { x: p[0], y: p[1], z: p[2], seg: 6, rows: 4, c: '$hair', k: 0.9 + 0.1 * (i % 3) + 0.2 * p[1] }); }); },
    long: function (b) {   // parted in the middle, down to the shoulders
      b.ball(0.382, 0.34, 0.366, { y: 0.065, z: -0.04, rx: -0.25, seg: lite() ? 9 : 14, rows: 6, bot: 1.7, c: '$hair', kf: function (x, y) { return 0.95 + 0.08 * y; } }); nape(b, 0.2);
      [-1, 1].forEach(function (s) { lock(b, [[s * 0.02, 0.37, 0.12, 0.07], [s * 0.17, 0.29, 0.26, 0.08], [s * 0.3, 0.12, 0.2, 0.07], [s * 0.345, -0.1, 0.13, 0.06], [s * 0.33, -0.3, 0.1, 0.03]], 1.06); lock(b, [[s * 0.33, 0.05, 0.0, 0.08], [s * 0.35, -0.18, -0.04, 0.075], [s * 0.3, -0.38, -0.08, 0.03]], 0.95); lock(b, [[s * 0.15, 0.0, -0.32, 0.11], [s * 0.16, -0.22, -0.32, 0.1], [s * 0.12, -0.42, -0.29, 0.04]], 0.92); });
    },
    bun: function (b) { HAIR.short(b); b.ball(0.125, 0.12, 0.125, { y: 0.36, z: -0.22, seg: 9, rows: 7, c: '$hair', df: function (x, y, z) { return 1 + 0.05 * Math.cos(Math.atan2(y, x) * 5 + z * 4); }, k: 1.05 }); b.tube([[0.07, 0.3, -0.18, 0.022], [0.0, 0.33, -0.12, 0.022], [-0.07, 0.3, -0.18, 0.022]], 5, { c: '#ff5d8f' }); },
    swept: function (b) {   // swept to one side
      b.ball(0.378, 0.335, 0.362, { y: 0.07, z: -0.04, rx: -0.3, seg: lite() ? 9 : 14, rows: 6, bot: 1.7, c: '$hair', kf: function (x, y) { return 0.95 + 0.08 * y; } }); nape(b);
      [[0.0, 1], [0.09, 1.08], [0.18, 0.96]].forEach(function (q) { lock(b, [[-0.26 + q[0] * 0.6, 0.2 + q[0] * 0.4, 0.2, 0.05], [-0.08 + q[0] * 0.4, 0.31 + q[0] * 0.18, 0.235 - q[0] * 0.5, 0.085], [0.14 + q[0] * 0.3, 0.29 + q[0] * 0.1, 0.23 - q[0] * 0.6, 0.075], [0.3, 0.17, 0.15 - q[0] * 0.4, 0.025]], q[1]); });
    }
  };
  // hats sit on the head at y = 0.15 or so; $hat is the hat, $cuff its trim
  var HAT = {
    beanie: function (b) {   // ribbed wool with a folded cuff and a pom-pom
      var n = lite() ? 12 : 22; nape(b);
      b.lathe([[0.372, 0.16, 0.85], [0.376, 0.22], [0.335, 0.36, 1.02], [0.2, 0.465, 1.02], [0, 0.5, 0.9]], n, { sz: 0.96, z: -0.02, c: '$hat', rf: function (a) { return 1 + 0.018 * Math.cos(a * 12); }, kf: function (a) { return 0.95 + 0.09 * Math.cos(a * 12); } });
      b.lathe([[0.36, 0.1, 0.8], [0.392, 0.115, 0.95], [0.402, 0.17, 1.03], [0.392, 0.23, 1.05], [0.36, 0.24, 0.8]], n, { sz: 0.955, z: -0.015, c: '$cuff', rf: function (a) { return 1 + 0.012 * Math.cos(a * 12); }, kf: function (a) { return 0.95 + 0.07 * Math.cos(a * 12); } });
      b.put({ y: 0.545, z: -0.03 }, function () { b.crown([[0, 0, 0, 0.115, 0, 1]], { det: 1, knobs: 9, bump: 0.24, c: '$cuff', seed: 2, leaves: 0 }); });
    },
    cap: function (b) {   // six panels, a button and a curved peak
      var n = lite() ? 12 : 18; nape(b);
      b.lathe([[0.376, 0.1, 0.82], [0.38, 0.17, 0.96], [0.352, 0.29, 1.02], [0.27, 0.385, 1.05], [0.14, 0.435, 1.05], [0, 0.45]], n, { sz: 0.96, z: -0.01, c: '$hat', kf: function (a) { var q = Math.abs(((a / TAU * 6) % 1 + 1) % 1 - 0.5); return q > 0.44 ? 0.86 : 1; } });
      b.ball(0.035, 0.022, 0.035, { y: 0.455, z: -0.01, seg: 7, rows: 4, c: '$cuff' });
      b.grid(8, 3, function (u, v) { var a = (u - 0.5) * 2, r = 0.33 + v * 0.27 * Math.sqrt(Math.max(0, 1 - a * a * 0.72)); return [Math.sin(a * 0.98) * r, 0.155 - a * a * 0.05 - v * 0.05, Math.cos(a * 0.98) * r * 0.98, 1.08 - 0.12 * v]; }, { c: '$hat2', two: true, flip: true });
      b.box(0.15, 0.1, 0.03, { y: 0.27, z: 0.338, rx: -0.32, r: 0.02, c: '$cuff' });
    },
    hard: function (b) {   // a hard hat: three ribs over the top, a rim that is longer in front
      var n = lite() ? 12 : 20; nape(b);
      b.lathe([[0.385, 0.13, 0.86], [0.39, 0.19], [0.362, 0.32, 1.03], [0.275, 0.415, 1.06], [0.14, 0.46, 1.08], [0, 0.475, 1.08]], n, { sz: 1, c: '$hat' });
      [-0.13, 0, 0.13].forEach(function (x, i) { var h = i === 1 ? 0.018 : 0; b.tube([[x * 1.05, 0.2, 0.375 - Math.abs(x) * 0.28, 0.022], [x, 0.36 + h, 0.3 - Math.abs(x) * 0.3, 0.032], [x * 0.95, 0.465 + h - Math.abs(x) * 0.14, 0.09, 0.034], [x * 0.95, 0.465 + h - Math.abs(x) * 0.14, -0.09, 0.034], [x, 0.36 + h, -0.3 + Math.abs(x) * 0.3, 0.032], [x * 1.05, 0.2, -0.375 + Math.abs(x) * 0.28, 0.022]], 5, { c: '$hat', k: 1.08, pt: true }); });
      b.grid(lite() ? 14 : 24, 2, function (u, v) { var a = u * TAU, fr = Math.max(0, Math.cos(a)), R = 0.37 + v * (0.07 + 0.1 * fr * fr); return [Math.sin(a) * R, 0.15 - v * (0.015 + 0.03 * fr), Math.cos(a) * R, 1.05 - 0.12 * v]; }, { c: '$hat', two: true, wrap: true, flip: true });
      b.slab(C.star(3, 0.07, 0.05, 0), 0.02, { y: 0.255, z: 0.386, rx: -0.2, c: '#ffffff' });
    },
    ranger: function (b) {   // a wide felt brim, rolled up at the sides, a pinched crown and a band
      var n = lite() ? 14 : 24; nape(b);
      b.grid(n, 3, function (u, v) { var a = u * TAU, s = Math.sin(a), R = 0.33 + v * 0.25; return [s * R, 0.17 + v * v * (s * s * 0.1 - 0.035), Math.cos(a) * R * 1.02, 1.06 - 0.16 * (1 - v)]; }, { c: '$hat', two: true, wrap: true, flip: true });
      b.lathe([[0.352, 0.16, 0.8], [0.345, 0.25], [0.32, 0.4, 1.02], [0.285, 0.475, 1.08], [0.2, 0.5, 1.02], [0.1, 0.465, 0.88], [0, 0.455, 0.84]], n, { c: '$hat', rf: function (a, y) { return y > 0.38 && y < 0.49 ? 1 - 0.09 * Math.max(0, Math.cos(a * 3 - 0)) : 1; } });
      b.lathe([[0.345, 0.185, 0.9], [0.362, 0.19], [0.355, 0.265, 1.08], [0.335, 0.27, 0.9]], n, { c: '$cuff' });
      b.tube([[0.352, 0.22, 0.05, 0.018], [0.4, 0.34, 0.0, 0.03], [0.4, 0.47, -0.06, 0.008]], 5, { c: '#ffffff', k: 0.98 });   // a feather in the band
    },
    crown: function (b) {
      HAIR.short(b); var n = lite() ? 14 : 28;
      b.ball(0.3, 0.17, 0.3, { y: 0.34, seg: 12, rows: 6, bot: 1.7, c: '#b3202c', df: function (x, y, z) { return 1 + 0.05 * Math.cos(Math.atan2(x, z) * 6); } });
      b.lathe([[0.3, 0.25, 0.85], [0.345, 0.255], [0.35, 0.3, 1.1], [0.335, 0.32], [0.338, 0.4, 1.05], [0.315, 0.41, 0.8], [0.31, 0.26, 0.6]], n, { c: '$hat' });
      for (var i = 0; i < 7; i++) { var a = i / 7 * TAU; b.lathe([[0.075, -0.01], [0.05, 0.08, 1.05], [0.0, 0.17, 1.2]], 4, { x: Math.sin(a) * 0.32, y: 0.4, z: Math.cos(a) * 0.32, ry: a, sz: 0.4, c: '$hat' }); b.ball(0.026, 0.026, 0.026, { x: Math.sin(a) * 0.32, y: 0.585, z: Math.cos(a) * 0.32, seg: 6, rows: 4, c: '#ffffff' }); b.ball(0.036, 0.045, 0.02, { x: Math.sin(a) * 0.342, y: 0.355, z: Math.cos(a) * 0.342, ry: a, seg: 6, rows: 4, c: i % 2 ? '#ff5d8f' : '#4fc3ff' }); }
    }
  };
  // moves the last clump that was added (a crown is always made round the middle)
  function pack(b) {
    // canvas, with a flap, two buckled straps, side pockets and a bedroll below. (the load sits on top of it)
    b.box(0.46, 0.44, 0.2, { y: 0.1, z: 0.1, r: 0.07, c: '$pack', kb: 0.82 });
    b.box(0.48, 0.17, 0.225, { y: 0.255, z: 0.095, r: 0.06, c: '$pack2' });
    [-0.12, 0.12].forEach(function (x) { b.box(0.045, 0.3, 0.02, { x: x, y: 0.14, z: -0.012, r: 0, c: '#5b3a22' }).box(0.06, 0.045, 0.02, { x: x, y: 0.1, z: -0.026, r: 0, c: '#ffd23f' }); });
    if (!lite()) [-1, 1].forEach(function (s) { b.box(0.07, 0.2, 0.15, { x: s * 0.255, y: 0.03, z: 0.1, r: 0.03, c: '$pack2' }); });
    b.cyl(0.075, 0.5, lite() ? 7 : 10, { rz: Math.PI / 2, y: -0.155, z: 0.07, c: '#e9dcc0', r: 0 }); [-0.13, 0.13].forEach(function (x) { b.cyl(0.081, 0.03, lite() ? 7 : 10, { rz: Math.PI / 2, x: x, y: -0.155, z: 0.07, c: '#5b3a22', r: 0 }); });
  }
  function haft(b) { b.tube([[0, -0.07, 0.012, 0.03, 0.9], [0, 0.0, 0, 0.026], [0, 0.3, -0.012, 0.027], [0, 0.72, 0, 0.027]], 6, { c: '#c98b4b', rf: function (a) { return 1 + 0.15 * Math.cos(a * 2); } }); b.box(0.09, 0.17, 0.062, { x: -0.02, y: 0.62, r: 0.012, c: '#e8453c' }); }
  function axeHead(b) { b.slab([[0.0, -0.075], [0.09, -0.062], [0.165, -0.115], [0.215, -0.15], [0.25, -0.075], [0.262, 0], [0.25, 0.075], [0.215, 0.15], [0.165, 0.115], [0.09, 0.062], [0.0, 0.075]], 0.055, { y: 0.62, r: 0.03, c: '$blade' }); }

  // ---------------------------------------------------------------- a person
  // look: { shirt, stripe (the check's dark lines; plaid: false for a plain shirt), pants, hat, cuff, skin, beard, hair,
  // bun, apron, hatKind: 'beanie' | 'cap' | 'hard' | 'none' | 'ranger' | 'crown', axe, clip, pack, noPack (a customer: things
  // are carried in the arms), style (a customer's top: 0 a tee, 1 a hoodie, 2 a jacket), hairKind (a bare head: short,
  // curly, long, swept), and for the shop's outfits (looks.js) bib, cape, badge, boots, glow (shirt, hat and cape shine a little) }
  var EYES = ['#5a3a1e', '#3f6fae', '#3f8a5a', '#6a4a2c'];
  // mine: the player's own, whose axe head stays a shape by itself (world.js turns it to gold)
  function person(look, mine) {
    look = look || {};
    var g = new THREE.Group(), body = new THREE.Group(), own = [], q = lite() ? 'l' : 'h'; g.add(body);
    var shirt = look.shirt || '#e8453c', pants = look.pants || '#3c6fd8', skin = look.skin || '#f6c9a0', beard = look.beard == null ? '#7a4524' : look.beard, hair = look.hair || beard || '#4a2f1a';
    var hat = look.hat || '#e8453c', packC = look.pack || '#8a5a32', cuff = look.cuff || '#ffffff', hk = look.hatKind === 'none' ? 'none' : HAT[look.hatKind] ? look.hatKind : 'beanie', plain = look.plaid === false, glow = look.glow || '';
    var pal = { shirt: plain ? shirt : '#ffffff', shirt2: plain ? dark(shirt, 0.86) : mix(shirt, look.stripe || '#2b1a1a', 0.32), pants: pants, turn: mix(pants, '#ffffff', 0.32), boots: look.boots || '#7a4e2c', skin: skin, skin2: dark(skin, 0.82), nose: mix(dark(skin, 0.95), '#ff7a6a', 0.16), blush: mix(skin, '#ff7f8e', 0.42), brow: hair, beard: beard || '#4a2f1a', hair: hair,
      eye: look.eye || EYES[(shirt.charCodeAt(1) + skin.charCodeAt(2) + hair.charCodeAt(3)) % 4], hat: hat, hat2: dark(hat, 0.9), cuff: cuff, apron: look.apron, apron2: look.apron && dark(look.apron, 0.84), bib: look.bib, bib2: look.bib && dark(look.bib, 0.78), badge: look.badge || '#ffd23f', cape: look.cape, pack: packC, pack2: dark(packC, 0.84) };
    pal.blade = '#cfd8e3';
    var GL = [0, 0, 0, glow ? 1 : 0], FAB = plain ? GL : [1, 0, 0, 0], FACE = [0, 1, 0, 0], NONE = [0, 0, 0, 0], bones = [body], parts = [];
    function part(on, key, draw, kind, z) { var sh = SHAPE[key]; if (!sh) { sh = SHAPE[key] = C(); draw(sh); } var i = bones.indexOf(on); if (i < 0) i = bones.push(on) - 1; parts.push({ key: key, sh: sh, bone: i, z: z || 0, kind: kind || NONE }); }
    // legs turn at the hip
    function legAt(x) { var p = new THREE.Group(); p.position.set(x, 0.62, 0); part(p, 'leg' + q, leg); body.add(p); return p; }
    var legL = legAt(-0.14), legR = legAt(0.14);
    var bits = { noPack: look.noPack, style: look.style || 0, apron: look.apron, bib: look.bib, badge: look.badge, cape: look.cape, pack0: !look.noPack };
    part(body, 'bits' + q + [!!bits.noPack, bits.style, !!bits.apron, !!bits.bib, !!bits.badge, !!bits.cape], bodyBits(bits));
    part(body, 'shirt' + q, shirtBody, FAB);
    if (look.cape) part(body, 'cape' + q, cape, GL);
    // the head, big and round
    var head = new THREE.Group(); head.position.set(0, 1.66, 0); body.add(head);
    var hd = hk === 'none' ? HAIR[look.bun ? 'bun' : look.hairKind || 'short'] : HAT[hk], hn = hk === 'none' ? (look.bun ? 'bun' : look.hairKind || 'short') : hk;
    if (glow && hk !== 'none') { part(head, 'face' + q + !!beard, face(!!beard), FACE); part(head, 'hat' + q + hn, hd, [0, 1, 0, 1]); }
    else part(head, 'head' + q + !!beard + hn, function (b) { hd(b); face(!!beard)(b); }, FACE);   // (no shade falls on a face: it is what you look at)
    part(head, 'eyes' + q + !!beard, eyes(!!beard), [0, 1, 1, 0]);
    // arms turn at the shoulder. Sleeves are rolled up, short on a tee, long on a hoodie or jacket
    var sl = look.noPack ? (look.style ? 'long' : 'tee') : 'roll', from = { roll: -0.24, tee: -0.14, long: -0.34 }[sl];
    function armAt(x) {
      var p = new THREE.Group(), s = x < 0 ? -1 : 1; p.position.set(x, 1.24, 0); body.add(p);
      part(p, 'sleeve' + q + sl, sleeve(sl), FAB); part(p, 'hand' + q + sl + s, hand(s, from));
      return p;
    }
    var armL = armAt(-0.43), armR = armAt(0.43);
    // the axe, held in the right hand (world.js swaps the head's material when it is gold)
    var axe = new THREE.Group(); axe.position.set(0, -0.48, 0.05); axe.rotation.x = -1.4; armR.add(axe);
    var blade = null; axe.visible = look.axe !== false;
    if (axe.visible) part(axe, 'haft', haft);
    if (mine) blade = put(axe, own, 'axehead', pal, axeHead, { mat: M.mat('#cfd8e3') }); else if (axe.visible) part(axe, 'axehead', axeHead);
    // a phone, for helpers caught scrolling instead of working (shown by the world when they slack)
    var ph = new THREE.Group(); ph.position.set(0, -0.6, 0.1); ph.rotation.x = 0.4; armL.add(ph);
    var phone = put(ph, own, 'phone', pal, function (b) { b.box(0.17, 0.26, 0.035, { r: 0.016, c: '#2b2d42' }).box(0.05, 0.012, 0.04, { y: 0.112, r: 0.003, c: '#5d6b82' }); }, { shadow: false });
    var screen = put(ph, own, 'screen', pal, function (b) { b.box(0.14, 0.21, 0.006, { z: 0.019, r: 0, c: '#7fe3ff' }); [[0.06, '#ffffff'], [0.02, '#ff8fb4'], [-0.03, '#ffffff'], [-0.07, '#ffd23f']].forEach(function (q2, i) { b.box(0.05 + 0.03 * (i % 2), 0.02, 0.006, { x: -0.02, y: q2[0], z: 0.023, r: 0, c: q2[1] }); }); }, { kind: 'basic' });
    phone.visible = screen.visible = false;
    if (look.clip) part(armL, 'clip', function (b) { b.put({ y: -0.53, z: 0.14, rx: 0.9 }, function () { b.box(0.34, 0.43, 0.03, { r: 0.02, c: '#c98b4b' }).box(0.28, 0.35, 0.012, { y: -0.015, z: 0.02, r: 0.004, c: '#ffffff' }).box(0.12, 0.05, 0.03, { y: 0.19, z: 0.025, r: 0.012, c: '#8a95a8' }); for (var i = 0; i < 4; i++) b.box(0.2 - 0.03 * (i % 2), 0.014, 0.006, { x: -0.01, y: 0.09 - i * 0.065, z: 0.028, r: 0, c: i === 1 ? '#2ec46b' : '#8a95a8' }); }); });
    // the stack sits here. Customers carry what they buy in their arms
    var back = new THREE.Group(); back.position.set(0, 0.9, -0.38); body.add(back);
    if (look.noPack) back.position.set(0, 0.55, 0.42); else part(back, 'pack' + q, pack, NONE, look.cape ? -0.12 : 0);   // (over a cape)
    var one = whole(g, own, parts, bones, pal, plain ? null : plaid(shirt, look.stripe || '#2b1a1a'), glow);
    g.userData = { whole: one, body: body, legL: legL, legR: legR, armL: armL, armR: armR, head: head, axe: axe, blade: blade, back: back, phone: [phone, screen], phase: Math.random() * 6, skins: own };
    return g;
  }

  M.person = person; M.refold = refold;
})();
